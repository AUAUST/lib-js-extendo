import { defined, freeze } from "@auaust/toolkit/object";

import {
  CommandUsageError,
  type CommandDeclaration,
  type CommandLookup,
  type CommandPath,
  type FailureDescriber,
  type OptionDeclaration,
  type ParsingCommandDeclaration,
  type ProgramDeclaration,
  type Resolution,
} from "#declarations";
import { runPhases } from "#engine/constants";
import { createCommandLookup } from "#engine/factories/createCommandLookup.ts";
import { createPhaseTimer } from "#engine/factories/createPhaseTimer.ts";
import { composeProgram } from "#engine/operations/composeProgram.ts";
import { loadCommandLayers } from "#engine/operations/loadCommandLayers.ts";
import { parseCommandTokens } from "#engine/operations/parseCommandTokens.ts";
import { readCommandMemory } from "#engine/operations/readCommandMemory.ts";
import { rejectCommand } from "#engine/operations/rejectCommand.ts";
import { checkConflictNames } from "#engine/utils/checkConflictNames.ts";
import { checkOptionValues } from "#engine/utils/checkOptionValues.ts";
import { describeOptionFlags } from "#engine/utils/describeOptionFlags.ts";
import { describeSpilledValues } from "#engine/utils/describeSpilledValues.ts";
import { readCommandParameters } from "#engine/utils/readCommandParameters.ts";
import { recordValues } from "#engine/utils/recordValues.ts";
import { suggestName } from "#engine/utils/suggestName.ts";
import type { PhaseTimer, SourceReader } from "#engine/apis";
import type {
  CommandTokens,
  ComposedProgram,
  Misspellings,
  ResolutionSettings,
} from "#engine/types";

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
  readonly misspelled: Misspellings;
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

function suggestNames({
  errors,
  misspelled,
}: PathProgress): Promise<CommandUsageError[]> {
  return Promise.all(
    errors.map(async (error) => {
      const misspelling = misspelled.get(error);

      if (misspelling === undefined) {
        return error;
      }

      const { name, candidates } = misspelling;

      return new CommandUsageError(
        `${error.message}${await suggestName(name, candidates)}`,
      );
    }),
  );
}

/**
 * Ends the path at `invocation`, or at a failure when it is `undefined` or any
 * usage error was found, those of unknown names completed by a suggestion.
 *
 * @effectful
 */
async function finish(
  progress: PathProgress,
  invocation:
    | Pick<
        Extract<Resolution, { kind: "invocation" }>,
        "path" | "declaration" | "commandOptions" | "parameters"
      >
    | undefined,
  unnamed = false,
): Promise<Resolution> {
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
    const reported = freeze(await suggestNames(progress));

    return {
      kind: "failure",
      path: freeze([...names]),
      errors: reported,
      ...defined({ scenario }),
      request: freeze({
        path: freeze([...names]),
        commands,
        errors: reported,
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
  {
    composed,
    errors,
    lookup,
    misspelled,
    runOptions,
    runValues,
    timer,
  }: PathProgress,
): Promise<RoutedLevel> {
  const tokens = timer.time(runPhases.routing, () => {
    checkConflictNames(declaration, layers, runOptions);

    return parseCommandTokens(
      declaration,
      {
        ...layers,
        runOptions,
        composed,
        runValues,
        misspelled,
        path: programPath,
      },
      args,
      errors,
    );
  });

  const { candidate, given } = tokens;

  if (candidate === undefined) {
    return { tokens, unresolved: false };
  }

  const match = await lookup.find(declaration, programPath, candidate.name);

  if (match.kind !== "found") {
    return {
      tokens: timer.time(runPhases.routing, candidate.readOn),
      unresolved: match.kind === "unresolved",
    };
  }

  const { command } = match;

  errors.push(...describeSkipped(given, programPath, command.name));

  return {
    tokens,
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
): Promise<Resolution> {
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
      commandOptions: freeze([...tokens.given.keys()]),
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
    misspelled: new Map(),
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

  const { commands, composed, errors, names, reader, runValues } = progress;

  let declaration = composed.root;
  let rest = args;

  for (;;) {
    const path = freeze([...names]);

    if (declaration.kind === "forwarding") {
      return finish(progress, {
        path,
        declaration,
        commandOptions: freeze([]),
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

    // @debt a declaration failing to load drops the run options given, --silent and --output included, its error printing without them
    if (layers.failure !== undefined) {
      throw layers.failure.error;
    }

    timer.time(runPhases.validation, () => {
      checkOptionValues(layers.options, tokens.given, errors, runValues);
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
 * the later not shadowable; when an option of a command on the path conflicts
 * with a name neither that command nor an extension declares.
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
