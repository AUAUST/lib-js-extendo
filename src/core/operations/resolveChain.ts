import { isFunction } from "@auaust/toolkit";
import { defined, freeze } from "@auaust/toolkit/object";

import { CommandUsageError } from "#core/errors/CommandUsageError.ts";
import { composeProgram } from "#core/operations/composeProgram.ts";
import { describeOptionFlags } from "#core/operations/describeOptionFlags.ts";
import { readCommandMemory } from "#core/operations/readCommandMemory.ts";
import { resolveInvocation } from "#core/operations/resolveInvocation.ts";
import { agreesInRun } from "#core/utils/agreesInRun.ts";
import { conflictingOptions } from "#core/utils/conflictingOptions.ts";
import { disagreeingRunOption } from "#core/utils/disagreeingRunOption.ts";
import { loadLazy } from "#core/utils/loadLazy.ts";
import { recordValues } from "#core/utils/recordValues.ts";
import type {
  ExtensionSplit,
  OptionDeclaration,
  ProgramDeclaration,
  Resolution,
  ResolutionSettings,
  RunResolution,
  SplitEngine,
} from "#core/types";

/**
 * Records in `given` the options `values` holds, adding to `errors` each one
 * conflicting with an option or disagreeing with a value `given` already holds.
 *
 * @confined
 */
function agreeOptions(
  values: ReadonlyMap<OptionDeclaration, unknown>,
  given: Map<OptionDeclaration, unknown>,
  errors: CommandUsageError[],
): void {
  const earlier = new Map(given);

  for (const [option, value] of values) {
    const conflicting = [...earlier.keys()].find((other) => {
      return (
        option.conflicts.includes(other.name) ||
        other.conflicts.includes(option.name)
      );
    });

    const previous = earlier.get(option);

    if (conflicting !== undefined) {
      errors.push(
        conflictingOptions(
          describeOptionFlags(option),
          describeOptionFlags(conflicting),
        ),
      );
    } else if (earlier.has(option) && !agreesInRun(value, previous)) {
      errors.push(
        disagreeingRunOption(describeOptionFlags(option), value, previous),
      );
    } else {
      given.set(option, value);
    }
  }
}

async function measureInvocation(
  program: ProgramDeclaration,
  args: readonly string[],
  settings: ResolutionSettings,
  position: number,
): Promise<Resolution> {
  const scope = `invocation ${position}`;
  const start = performance.now();

  try {
    return await resolveInvocation(program, args, { ...settings, scope });
  } finally {
    performance.measure(scope, { start, end: performance.now() });
  }
}

/**
 * Resolves each invocation `split` makes of `args` from the program's root; the
 * options of extensions they give apply to the whole run and must agree. An
 * invocation failing to resolve, or one `split` refuses, fails the chain.
 */
export async function resolveChain(
  program: ProgramDeclaration,
  args: readonly string[],
  { engine }: ExtensionSplit,
  settings: ResolutionSettings,
): Promise<RunResolution> {
  const {
    options,
  } = await composeProgram(program, settings, readCommandMemory());

  const splitter = await loadLazy<SplitEngine>({
    load() {
      return isFunction(engine) ? engine() : engine;
    },
  });

  const split = splitter.split(args);
  const [only = [], ...others] = split;

  if (others.length === 0) {
    return resolveInvocation(program, only, settings);
  }

  const resolutions = await Promise.all(
    split.map((invocation, index) => {
      return measureInvocation(program, invocation, settings, index + 1);
    }),
  );

  const [first] = resolutions;

  if (first === undefined) {
    throw new Error("A chain holds no invocation");
  }

  const given = new Map<OptionDeclaration, unknown>();
  const errors: CommandUsageError[] = [];
  const invocations: Exclude<Resolution, { kind: "failure" }>[] = [];

  for (const [index, resolution] of resolutions.entries()) {
    const found: CommandUsageError[] = [];

    if (resolution.kind === "failure") {
      found.push(...resolution.errors);
    } else {
      const refusal = splitter.refuse?.(resolution);

      if (refusal !== undefined) {
        found.push(new CommandUsageError(refusal));
      }

      invocations.push(resolution);
    }

    agreeOptions(resolution.given, given, found);

    errors.push(
      ...found.map(({ message }) => {
        return new CommandUsageError(`invocation ${index + 1}: ${message}`);
      }),
    );
  }

  const shared = {
    path: first.path,
    ...defined({
      scenario: first.kind === "takeOver" ? undefined : first.scenario,
    }),
    given,
    values: recordValues([...options.keys()], given),
  };

  if (errors.length > 0) {
    return {
      kind: "failure",
      ...shared,
      errors: freeze(errors),
      request: freeze({
        path: first.path,
        commands: [program.root] as const,
        errors,
        unnamed: false,
      }),
    };
  }

  return {
    kind: "chain",
    ...shared,
    invocations: freeze(invocations),
  };
}
