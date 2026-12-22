import { assemble } from "@auaust/toolkit/array";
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
import { readCommandArguments } from "#core/operations/readCommandArguments.ts";
import { readCommandMemory } from "#core/operations/readCommandMemory.ts";
import { rejectCommand } from "#core/operations/rejectCommand.ts";
import { isCommandUsageError } from "#core/utils/isCommandUsageError.ts";
import { recordValues } from "#core/utils/recordValues.ts";
import type { PhaseTimer } from "#core/apis";
import type {
  CommandDeclaration,
  CommandPath,
  CommandTokens,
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

/** @confined */
function createParameters(
  declaration: ParsingCommandDeclaration,
  path: CommandPath,
  options: readonly OptionDeclaration[],
  given: GivenValues,
  argumentValues: readonly unknown[],
  errors: CommandUsageError[],
): readonly unknown[] {
  const values = assemble(
    argumentValues,
    declaration.options.length > 0 && [recordValues(options, given)],
  );

  if (declaration.parse === undefined) {
    return values;
  }

  try {
    return declaration.parse(...values, {
      path,
      options: recordValues(options, given),
    });
  } catch (error) {
    if (isCommandUsageError(error)) {
      errors.push(error);

      return values;
    }

    throw error;
  }
}

async function resolvePath(
  program: ProgramDeclaration,
  args: readonly string[],
  settings: ResolutionSettings,
  timer: PhaseTimer,
): Promise<Resolution> {
  const memory = readCommandMemory();

  const composed = await composeProgram(program, settings, memory);

  const { root } = composed;
  const runOptions = [...composed.options.keys()];
  const runValues = new Map<OptionDeclaration, unknown>();
  const errors: CommandUsageError[] = [];
  const names: string[] = [];

  let scenario: string | undefined;
  let describe: FailureDescriber | undefined;

  const commands: [CommandDeclaration, ...CommandDeclaration[]] = [root];

  const lookup = createCommandLookup(memory, (load) => {
    return timer.timeAsync(runPhases.sources, load);
  });

  function readValues(): Pick<Resolution, "given" | "values"> {
    return {
      given: runValues,
      values: recordValues(runOptions, runValues),
    };
  }

  function finish(
    invocation:
      | Omit<
          Extract<Resolution, { kind: "invocation" }>,
          "kind" | "commands" | "given" | "values"
        >
      | undefined,
    unnamed = false,
  ): Resolution {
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
        ...readValues(),
      };
    }

    return {
      kind: "invocation",
      ...invocation,
      commands,
      ...defined({ scenario, describe }),
      ...readValues(),
    };
  }

  let declaration: CommandDeclaration = root;
  let rest = args;

  for (;;) {
    const path = freeze([...names]);
    const programPath = [root.name, ...path];

    if (declaration.kind === "forwarding") {
      return finish({
        path,
        declaration,
        parameters: freeze([freeze([...rest])]),
      });
    }

    const current = declaration;

    scenario = current.scenario ?? scenario;

    describe = current.describe ?? describe;

    const layers = await timer.timeAsync(runPhases.layers, () => {
      return loadCommandLayers(current, path, memory.reader);
    });

    function parse(
      routing: boolean,
      values: Map<OptionDeclaration, unknown>,
      found: CommandUsageError[],
      tokens = rest,
    ): CommandTokens {
      return timer.time(runPhases.routing, () => {
        return parseCommandTokens(
          current,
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
      current.subcommands.length > 0,
      routingValues,
      routingErrors,
    );

    const { candidate } = routed;

    const match = candidate === undefined
      ? undefined
      : await lookup.find(current, programPath, candidate.name);

    const route = match?.kind === "found" ? match.command : undefined;

    let level = routed;

    if (candidate === undefined || route !== undefined) {
      for (const [option, value] of routingValues) {
        runValues.set(option, value);
      }

      errors.push(...routingErrors);

      if (route !== undefined) {
        errors.push(...describeSkipped(routed.given, programPath, route.name));
      }
    } else {
      const unrouted = declaration.action === undefined;

      level = parse(
        false,
        runValues,
        errors,
        unrouted ? rest.slice(0, rest.length - candidate.args.length) : rest,
      );
    }

    const extension = level.request && composed.options.get(level.request);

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
        ...readValues(),
      };
    }

    if (layers.failure !== undefined) {
      throw layers.failure.error;
    }

    timer.time(runPhases.validation, () => {
      checkOptionValues(layers.options, level.given, errors);
    });

    if (route !== undefined && candidate !== undefined) {
      names.push(route.name);

      commands.push(route);

      declaration = route;
      rest = candidate.args;

      continue;
    }

    if (declaration.action === undefined || match?.kind === "unresolved") {
      const [name] = level.positionals;

      if (level.blocked) {
        return finish(undefined);
      }

      if (name === undefined) {
        errors.push(new CommandUsageError("no command given"));

        return finish(undefined, true);
      }

      errors.push(
        await rejectCommand(lookup, current, name, { path: programPath }),
      );

      return finish(undefined);
    }

    const parameters = timer.time(runPhases.validation, () => {
      const argumentValues = readCommandArguments(
        current,
        path,
        layers,
        level.positionals,
        errors,
      );

      return errors.length > 0
        ? undefined
        : createParameters(
            current,
            path,
            layers.options,
            level.given,
            argumentValues,
            errors,
          );
    });

    if (errors.length > 0) {
      errors.push(...describeSpilledValues(level.spilled));
    }

    if (parameters === undefined) {
      return finish(undefined);
    }

    return finish({
      path,
      declaration,
      parameters: freeze([...parameters]),
    });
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
