import { defined } from "@auaust/toolkit/object";

import { applySets } from "#engine/operations/applySets.ts";
import { redirectRun } from "#engine/operations/redirectRun.ts";
import { resolveRun } from "#engine/operations/resolveRun.ts";
import { listGivenNames } from "#engine/utils/listGivenNames.ts";
import { listReached } from "#engine/utils/listReached.ts";
import type { ExtensionDeclaration, ProgramDeclaration } from "#declarations";
import type { OwnedRun, RunVerbosity } from "#engine/apis";
import type { HandOver, RunResolution } from "#engine/types";
import type { Output } from "#scenarios";

interface ResolvedRun extends Awaited<ReturnType<typeof resolveRun>> {
  /**
   * The arguments it resolves.
   */
  readonly args: readonly string[];
}

/**
 * What `resolved` resolves to once `isHandedOver` was asked whether something
 * else runs it, broken by what asking threw; `undefined` when something does.
 */
async function offerRun(
  { resolution, args }: ResolvedRun,
  isHandedOver: (request: Parameters<HandOver>[0]) => Promise<boolean>,
): Promise<RunResolution | undefined> {
  try {
    const reached = listReached(resolution);

    return (await isHandedOver({ args, reached })) ? undefined : resolution;
  } catch (error) {
    return {
      kind: "broken",
      error,
      ...defined({ scenario: readScenario(resolution) }),
      given: resolution.given,
      values: resolution.values,
    };
  }
}

type AppliedSets = Awaited<ReturnType<typeof applySets>>;

function readScenario(resolution: RunResolution): string | undefined {
  return resolution.kind === "takeOver" ? undefined : resolution.scenario;
}

/**
 * Resolves what a run given `args` executes, and the scenario it prints for,
 * letting the extensions it triggers set it, then one redirect it when it names
 * no command: `waited` milliseconds later, the arguments answered resolve anew.
 * `undefined` once the run is over or handed over instead.
 */
export async function settleRun(
  program: ProgramDeclaration,
  {
    args,
    output,
    extensions: given,
    verbosity,
    setProgram,
    onResolved,
    isHandedOver,
  }: {
    readonly args: readonly string[];
    readonly output: Output;
    readonly extensions: readonly ExtensionDeclaration[];
    readonly verbosity: RunVerbosity;
    readonly setProgram: OwnedRun["setProgram"];
    /**
     * Called each time arguments resolve, before anything acts on them.
     */
    onResolved(resolved: ResolvedRun): void;
    /**
     * Whether something else runs what resolved, asked right after `onResolved`.
     */
    isHandedOver(request: Parameters<HandOver>[0]): Promise<boolean>;
  },
): Promise<
  (ResolvedRun & AppliedSets & { readonly waited: number }) | undefined
> {
  async function resolve(resolving: readonly string[]) {
    const resolved = {
      ...(await resolveRun(program, resolving, { output, extensions: given })),
      args: resolving,
    };

    onResolved(resolved);
    setProgram(resolved.inspector);

    const { extensions } = resolved;

    const resolution = await offerRun(resolved, isHandedOver);

    if (resolution === undefined) {
      return;
    }

    const sets = await applySets(extensions, listGivenNames(resolution), {
      values: resolution.values,
      scenario: readScenario(resolution),
      setVerbosity: verbosity.set,
    });

    return {
      ...resolved,
      resolution,
      ...sets,
    };
  }

  const resolved = await resolve(args);

  if (resolved === undefined) {
    return;
  }

  const redirected = resolved.failures.length === 0
    ? await redirectRun(resolved.resolution, {
        ...resolved,
        program,
        output,
      })
    : undefined;

  if (redirected === undefined) {
    return { ...resolved, waited: 0 };
  }

  const settled = redirected.args && (await resolve(redirected.args));

  return settled && { ...settled, waited: redirected.waited };
}
