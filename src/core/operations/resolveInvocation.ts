import { defined, freeze } from "@auaust/toolkit/object";

import { runPhases } from "#core/constants";
import { CommandUsageError } from "#core/errors/CommandUsageError.ts";
import { createCommandLookup } from "#core/factories/createCommandLookup.ts";
import { createPhaseTimer } from "#core/factories/createPhaseTimer.ts";
import { checkOptionValues } from "#core/operations/checkOptionValues.ts";
import { composeProgram } from "#core/operations/composeProgram.ts";
import { describeOptionFlags } from "#core/operations/describeOptionFlags.ts";
import { describeSpilledValues } from "#core/operations/describeSpilledValues.ts";
import { loadCommandLayers } from "#core/operations/loadCommandLayers.ts";
import { parseCommandTokens } from "#core/operations/parseCommandTokens.ts";
import { readCommandMemory } from "#core/operations/readCommandMemory.ts";
import { readCommandParameters } from "#core/operations/readCommandParameters.ts";
import { rejectCommand } from "#core/operations/rejectCommand.ts";
import { recordValues } from "#core/utils/recordValues.ts";
import type { CommandLookup, PhaseTimer, SourceReader } from "#core/apis";
import type {
  CommandDeclaration,
  CommandPath,
  CommandTokens,
  ComposedProgram,
  FailureDescriber,
  OptionDeclaration,
  ParsingCommandDeclaration,
  ProgramDeclaration,
  Resolution,
  ResolutionSettings,
} from "#core/types";

type GivenValues = ReadonlyMap<OptionDeclaration, unknown>;

function describeSkipped(
  given: GivenValues,
  path: readonly string[],
  subcommand: string,
): CommandUsageError[] {
  return [...given.keys()].map((option) => {
    return new CommandUsageError(
      `option '${describeOptionFlags(option)}' applies to '${path.join(" ")}', which does not run when '${subcommand}' is given: give it after '${subcommand}'`,
    );
  });
}

/**
 * How far a program's path resolved, and what every level of it shares.
 */
interface PathProgress {
  readonly composed: ComposedProgram;
  readonly lookup: CommandLookup;
  readonly reader: SourceReader;
  readonly timer: PhaseTimer;
  /**
   * The options every command of the path accepts, and the values given to them.
   */
  readonly runOptions: readonly OptionDeclaration[];
  readonly runValues: Map<OptionDeclaration, unknown>;
  readonly errors: CommandUsageError[];
  readonly names: string[];
  readonly commands: [CommandDeclaration, ...CommandDeclaration[]];
  scenario?: string | undefined;
  describe?: FailureDescriber | undefined;
}

/**
 * One command of the path, its layers loaded.
 */
interface Level {
  readonly declaration: ParsingCommandDeclaration;
  readonly path: CommandPath;
  /**
   * The path from the program's name.
   */
  readonly programPath: CommandPath;
  readonly layers: Awaited<ReturnType<typeof loadCommandLayers>>;
  readonly args: readonly string[];
}

/**
 * What the tokens of a level yield, and the subcommand they route to.
 */
interface RoutedLevel {
  readonly tokens: CommandTokens;
  readonly route?: {
    readonly command: CommandDeclaration;
    readonly args: readonly string[];
  };
  /**
   * Whether a name matched nothing after a loader failed.
   */
  readonly unresolved: boolean;
}

function readValues({
  runOptions,
  runValues,
}: PathProgress): Pick<Resolution, "given" | "values"> {
  return {
    given: runValues,
    values: recordValues(runOptions, runValues),
  };
}

/**
 * Ends the path at `invocation`, or at a failure when it is `undefined` or any
 * usage error was found.
 *
 * @effectful
 */
function finish(
  progress: PathProgress,
  invocation:
    | Pick<
        Extract<Resolution, { kind: "invocation" }>,
        "path" | "declaration" | "parameters"
      >
    | undefined,
  unnamed = false,
): Resolution {
  const {
    commands,
    describe,
    errors,
    names,
    runOptions,
    runValues,
    scenario,
    timer,
  } = progress;

  timer.time(runPhases.validation, () => {
    checkOptionValues(runOptions, runValues, errors);
  });

  if (invocation === undefined || errors.length > 0) {
    return {
      kind: "failure",
      path: freeze([...names]),
      errors: freeze(errors),
      ...defined({ scenario }),
      request: freeze({
        path: freeze([...names]),
        commands,
        errors,
        unnamed,
      }),
      ...readValues(progress),
    };
  }

  return {
    kind: "invocation",
    ...invocation,
    commands,
    ...defined({ scenario, describe }),
    ...readValues(progress),
  };
}

/**
 * Parses the tokens of a level and finds the subcommand they route to, adding
 * its run options' values and its usage errors to the progress.
 */
async function routeLevel(
  { declaration, programPath, layers, args }: Level,
  { composed, errors, lookup, runOptions, runValues, timer }: PathProgress,
): Promise<RoutedLevel> {
  function parse(
    routing: boolean,
    values: Map<OptionDeclaration, unknown>,
    found: CommandUsageError[],
    tokens = args,
  ): CommandTokens {
    return timer.time(runPhases.routing, () => {
      return parseCommandTokens(
        declaration,
        {
          options: layers.options,
          arguments: layers.arguments,
          choices: layers.choices,
          runOptions,
          composed,
          runValues: values,
          routing,
          path: programPath,
        },
        tokens,
        found,
      );
    });
  }

  // @debt a group whose first positional names no subcommand parses its tokens twice, the first pass into scratch values, since routing awaits loaders while parsing stays synchronous
  const routingValues = new Map(runValues);
  const routingErrors: CommandUsageError[] = [];

  const routed = parse(
    declaration.subcommands.length > 0,
    routingValues,
    routingErrors,
  );

  const { candidate } = routed;

  const match = candidate === undefined
    ? undefined
    : await lookup.find(declaration, programPath, candidate.name);

  const command = match?.kind === "found" ? match.command : undefined;

  if (candidate !== undefined && command === undefined) {
    const unrouted = declaration.action === undefined;

    return {
      tokens: parse(
        false,
        runValues,
        errors,
        unrouted ? args.slice(0, args.length - candidate.args.length) : args,
      ),
      unresolved: match?.kind === "unresolved",
    };
  }

  for (const [option, value] of routingValues) {
    runValues.set(option, value);
  }

  errors.push(...routingErrors);

  if (candidate === undefined || command === undefined) {
    return { tokens: routed, unresolved: false };
  }

  errors.push(...describeSkipped(routed.given, programPath, command.name));

  return {
    tokens: routed,
    route: { command, args: candidate.args },
    unresolved: false,
  };
}

/**
 * Ends the path at a command its tokens name no subcommand of, though it
 * cannot run alone.
 */
async function finishUnrouted(
  { declaration, programPath }: Level,
  { blocked, positionals: [name] }: CommandTokens,
  progress: PathProgress,
): Promise<Resolution> {
  const { errors, lookup } = progress;

  if (blocked) {
    return finish(progress, undefined);
  }

  if (name === undefined) {
    errors.push(new CommandUsageError("no command given"));

    return finish(progress, undefined, true);
  }

  errors.push(
    await rejectCommand(lookup, declaration, name, { path: programPath }),
  );

  return finish(progress, undefined);
}

/**
 * Ends the path at the command to run, reading its parameters.
 *
 * @effectful
 */
function finishCommand(
  { declaration, path, layers }: Level,
  tokens: CommandTokens,
  progress: PathProgress,
): Resolution {
  const { errors, timer } = progress;

  const parameters = timer.time(runPhases.validation, () => {
    return readCommandParameters(
      declaration,
      {
        path,
        layers,
        given: tokens.given,
        positionals: tokens.positionals,
      },
      errors,
    );
  });

  if (errors.length > 0) {
    errors.push(...describeSpilledValues(tokens.spilled));
  }

  return finish(
    progress,
    parameters && {
      path,
      declaration,
      parameters: freeze([...parameters]),
    },
  );
}

async function startPath(
  program: ProgramDeclaration,
  settings: ResolutionSettings,
  timer: PhaseTimer,
): Promise<PathProgress> {
  const memory = readCommandMemory();

  const composed = await composeProgram(program, settings, memory);

  return {
    composed,
    lookup: createCommandLookup(memory, (load) => {
      return timer.timeAsync(runPhases.sources, load);
    }),
    reader: memory.reader,
    timer,
    runOptions: [...composed.options.keys()],
    runValues: new Map(),
    errors: [],
    names: [],
    commands: [composed.root],
  };
}

async function resolvePath(
  program: ProgramDeclaration,
  args: readonly string[],
  settings: ResolutionSettings,
  timer: PhaseTimer,
): Promise<Resolution> {
  const progress = await startPath(program, settings, timer);

  const { commands, composed, errors, names, reader } = progress;

  let declaration = composed.root;
  let rest = args;

  for (;;) {
    const path = freeze([...names]);

    if (declaration.kind === "forwarding") {
      return finish(progress, {
        path,
        declaration,
        parameters: freeze([freeze([...rest])]),
      });
    }

    const current = declaration;

    progress.scenario = current.scenario ?? progress.scenario;
    progress.describe = current.describe ?? progress.describe;

    const layers = await timer.timeAsync(runPhases.layers, () => {
      return loadCommandLayers(current, path, reader);
    });

    const level: Level = {
      declaration: current,
      path,
      programPath: [composed.root.name, ...path],
      layers,
      args: rest,
    };

    const { tokens, route, unresolved } = await routeLevel(level, progress);

    const extension = tokens.request && composed.options.get(tokens.request);

    if (extension !== undefined) {
      return {
        kind: "takeOver",
        path,
        extension,
        request: freeze({
          path,
          commands,
          errors: freeze([]),
          unnamed: false,
        }),
        ...readValues(progress),
      };
    }

    if (layers.failure !== undefined) {
      throw layers.failure.error;
    }

    timer.time(runPhases.validation, () => {
      checkOptionValues(layers.options, tokens.given, errors);
    });

    if (route === undefined) {
      return current.action === undefined || unresolved
        ? finishUnrouted(level, tokens, progress)
        : finishCommand(level, tokens, progress);
    }

    names.push(route.command.name);

    commands.push(route.command);

    declaration = route.command;
    rest = route.args;
  }
}

/**
 * Resolves `args`, the arguments after a program's name, to an invocation without
 * loading any action: routes them, loads each command's layers and validates every
 * option and argument, each binding to the command it follows, which must run.
 * Times each phase behind `scope`; usage errors suggest the closest known name.
 *
 * @throws {TypeError} When two sources of a group that load provide one name,
 * the later not shadowable.
 * @throws {Error} When a source provides a name after a loader fails, that
 * loader's error; when the mount a name matches fails to load.
 * @throws {unknown} What a failing layer of a command on the path throws, unless
 * an extension takes that command over.
 */
export async function resolveInvocation(
  program: ProgramDeclaration,
  args: readonly string[],
  {
    scope,
    ...settings
  }: ResolutionSettings & {
    /**
     * Names the invocation in the measures of its phases.
     */
    readonly scope?: string;
  },
): Promise<Resolution> {
  const timer = createPhaseTimer(scope);

  try {
    return await resolvePath(program, args, settings, timer);
  } finally {
    timer.measure();
  }
}
