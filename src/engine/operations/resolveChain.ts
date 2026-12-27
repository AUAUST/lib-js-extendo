import { flatMap, last, map } from "@auaust/toolkit/array";
import { awaitAll } from "@auaust/toolkit/async";
import { defined, freeze } from "@auaust/toolkit/object";

import {
  CommandUsageError,
  type ExtensionSplit,
  type OptionDeclaration,
  type Resolution,
  type SplitEngine,
} from "#declarations";
import { readClock } from "#engine/operations/readClock.ts";
import { recordPhase } from "#engine/operations/recordPhase.ts";
import { resolveCommand } from "#engine/operations/resolveCommand.ts";
import { agreesInRun } from "#engine/utils/agreesInRun.ts";
import { describeOptionFlags } from "#engine/utils/describeOptionFlags.ts";
import { disagreeingRunOption } from "#engine/utils/disagreeingRunOption.ts";
import { findConflicts } from "#engine/utils/findConflicts.ts";
import { loadLazy } from "#engine/utils/loadLazy.ts";
import { recordValues } from "#engine/utils/recordValues.ts";
import type {
  BrokenResolution,
  CommandMemory,
  ComposedProgram,
  RunResolution,
} from "#engine/types";

/**
 * Records in `given` the options `values` holds, adding to `errors` each one
 * conflicting with `separator` or an option `given` already holds, or disagreeing
 * with its value there.
 *
 * @confined
 */
function agreeOptions(
  values: ReadonlyMap<OptionDeclaration, unknown>,
  given: Map<OptionDeclaration, unknown>,
  separator: OptionDeclaration,
  errors: CommandUsageError[],
): void {
  const earlier = new Map(given);

  for (const [option, value] of values) {
    const [conflict] = findConflicts([option], [separator, ...earlier.keys()]);

    const previous = earlier.get(option);

    if (conflict !== undefined) {
      errors.push(conflict);
    } else if (earlier.has(option) && !agreesInRun(value, previous)) {
      errors.push(
        disagreeingRunOption(describeOptionFlags(option), value, previous),
      );
    } else {
      given.set(option, value);
    }
  }
}

/**
 * The options one invocation's command may conflict with although the invocation
 * does not hold them: `separator`, and those of extensions given to another
 * of `resolutions`.
 *
 * @pure
 */
function listOutside(
  resolution: Resolution,
  resolutions: readonly RunResolution[],
  separator: OptionDeclaration,
): OptionDeclaration[] {
  const given = flatMap(resolutions, (other) => {
    return [...other.given.keys()];
  });

  return [...new Set([separator, ...given])].filter((option) => {
    return !resolution.given.has(option);
  });
}

/**
 * Whether the path of `resolution` ends at a command taking its arguments
 * as they come.
 *
 * @pure
 */
function endsForwarding(resolution: Resolution | BrokenResolution): boolean {
  if (resolution.kind === "broken") {
    return false;
  }

  const {
    commands,
  } = resolution.kind === "invocation" ? resolution : resolution.request;

  return last(commands)?.kind === "forwarding";
}

async function measureInvocation(
  composed: ComposedProgram,
  args: readonly string[],
  memory: CommandMemory,
  position: number,
): Promise<Resolution | BrokenResolution> {
  const scope = `invocation ${position}`;
  const start = readClock();

  try {
    return await resolveCommand(composed, args, { memory, scope });
  } finally {
    recordPhase(scope, { start, duration: readClock() - start });
  }
}

/**
 * Resolves each invocation of a chain, or none past the first when that one
 * reaches a forwarding command, returning `undefined`: what follows is no chain
 * but that command's arguments.
 */
async function measureChain(
  composed: ComposedProgram,
  [leading, ...others]: readonly [readonly string[], ...(readonly string[])[]],
  memory: CommandMemory,
): Promise<(Resolution | BrokenResolution)[] | undefined> {
  const opening = await measureInvocation(composed, leading, memory, 1);

  if (endsForwarding(opening)) {
    return;
  }

  const following = await awaitAll(
    map(others, (invocation, index) => {
      return measureInvocation(composed, invocation, memory, index + 2);
    }),
  );

  return [opening, ...following];
}

/**
 * The first of `resolutions` that broke, holding the options given to any.
 *
 * @pure
 */
function findBroken(
  { options }: ComposedProgram,
  resolutions: readonly (Resolution | BrokenResolution)[],
): BrokenResolution | undefined {
  const broken = resolutions.find((each) => each.kind === "broken");

  if (broken === undefined) {
    return;
  }

  const given = new Map(
    resolutions.flatMap((each) => {
      return [...each.given];
    }),
  );

  return {
    ...broken,
    given,
    values: recordValues([...options.keys()], given),
  };
}

/**
 * Why `resolution`, one of the chain's `resolutions`, may not run in it.
 */
function findRefusals(
  resolution: Resolution,
  resolutions: readonly Resolution[],
  {
    splitter,
    separator,
  }: {
    readonly splitter: SplitEngine;
    readonly separator: OptionDeclaration;
  },
): CommandUsageError[] {
  if (resolution.kind === "failure") {
    return [...resolution.errors];
  }

  const refusal = splitter.refuse?.(resolution);

  const refusals = refusal === undefined
    ? []
    : [new CommandUsageError(refusal)];

  return resolution.kind === "invocation"
    ? [
        ...refusals,
        ...findConflicts(
          resolution.commandOptions,
          listOutside(resolution, resolutions, separator),
        ),
      ]
    : refusals;
}

/**
 * Resolves each invocation `engine` splits `args` into on `separator`, or `args`
 * whole when the first reaches a forwarding command. Extensions' options apply to
 * the whole run: they must agree and conflict with no command's. An invocation
 * failing, or refused, fails the chain; a broken one breaks it.
 */
export async function resolveChain(
  composed: ComposedProgram,
  args: readonly string[],
  {
    engine,
    separator,
  }: Pick<ExtensionSplit, "engine"> & {
    readonly separator: OptionDeclaration;
  },
  memory: CommandMemory,
): Promise<RunResolution> {
  const splitter = await loadLazy(engine);

  const split = splitter.split(args);
  const [leading = [], ...others] = split;

  if (others.length === 0) {
    return resolveCommand(composed, leading, { memory });
  }

  const measured = await measureChain(composed, [leading, ...others], memory);

  // @debt a forwarding run resolves its command twice, `--timings` listing the first as `invocation 1` though it has no chain
  if (measured === undefined) {
    return resolveCommand(composed, args, { memory });
  }

  const broken = findBroken(composed, measured);

  if (broken !== undefined) {
    return broken;
  }

  const resolutions = measured.filter((each) => each.kind !== "broken");

  const [first] = resolutions;

  if (first === undefined) {
    throw new Error("A chain holds no invocation");
  }

  const given = new Map<OptionDeclaration, unknown>();
  const errors: CommandUsageError[] = [];
  const invocations: Exclude<Resolution, { kind: "failure" }>[] = [];

  for (const [index, resolution] of resolutions.entries()) {
    const found = findRefusals(resolution, resolutions, {
      splitter,
      separator,
    });

    if (resolution.kind !== "failure") {
      invocations.push(resolution);
    }

    agreeOptions(resolution.given, given, separator, found);

    errors.push(
      ...map(found, ({ message }) => {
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
    values: recordValues([...composed.options.keys()], given),
  };

  if (errors.length > 0) {
    return {
      kind: "failure",
      ...shared,
      errors: freeze(errors),
      request: freeze({
        path: first.path,
        commands: [composed.root] as const,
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
