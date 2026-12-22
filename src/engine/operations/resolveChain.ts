import { defined, freeze } from "@auaust/toolkit/object";

import {
  CommandUsageError,
  type ExtensionSplit,
  type OptionDeclaration,
  type ProgramDeclaration,
  type Resolution,
} from "#declarations";
import { resolveInvocation } from "#engine/operations/resolveInvocation.ts";
import { agreesInRun } from "#engine/utils/agreesInRun.ts";
import { conflictingOptions } from "#engine/utils/conflictingOptions.ts";
import { describeOptionFlags } from "#engine/utils/describeOptionFlags.ts";
import { disagreeingRunOption } from "#engine/utils/disagreeingRunOption.ts";
import { loadLazy } from "#engine/utils/loadLazy.ts";
import { recordValues } from "#engine/utils/recordValues.ts";
import type { ResolutionSettings, RunResolution } from "#engine/types";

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
    performance.measure(scope, { start });
  }
}

/**
 * Resolves each invocation `engine` splits `args` into from the program's root;
 * `options`, those of extensions, apply to the whole run and must agree. An
 * invocation failing to resolve, or one `engine` refuses, fails the chain.
 */
export async function resolveChain(
  program: ProgramDeclaration,
  args: readonly string[],
  {
    engine,
    options,
  }: Pick<ExtensionSplit, "engine"> & {
    readonly options: readonly OptionDeclaration[];
  },
  settings: ResolutionSettings,
): Promise<RunResolution> {
  const splitter = await loadLazy(engine);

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
    values: recordValues(options, given),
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
