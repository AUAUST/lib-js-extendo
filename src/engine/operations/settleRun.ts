import { applySets } from "#engine/operations/applySets.ts";
import { redirectRun } from "#engine/operations/redirectRun.ts";
import { resolveRun } from "#engine/operations/resolveRun.ts";
import { listGivenNames } from "#engine/utils/listGivenNames.ts";
import type { ExtensionDeclaration, ProgramDeclaration } from "#declarations";
import type { OwnedRun, RunVerbosity } from "#engine/apis";
import type { RunResolution } from "#engine/types";
import type { Output } from "#scenarios";

interface ResolvedRun extends Awaited<ReturnType<typeof resolveRun>> {
  /**
   * The arguments it resolves.
   */
  readonly args: readonly string[];
}

type AppliedSets = Awaited<ReturnType<typeof applySets>>;

function readScenario(resolution: RunResolution): string | undefined {
  return resolution.kind === "takeOver" ? undefined : resolution.scenario;
}

/**
 * Resolves what a run given `args` executes, and the scenario it prints for,
 * letting the extensions it triggers set it, then one redirect it when it names
 * no command: `waited` milliseconds later, the arguments answered resolve anew.
 * `undefined` once the run is over instead.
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

    const { resolution, extensions } = resolved;

    const sets = await applySets(extensions, listGivenNames(resolution), {
      values: resolution.values,
      scenario: readScenario(resolution),
      setVerbosity: verbosity.set,
    });

    return { ...resolved, ...sets };
  }

  const resolved = await resolve(args);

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

  return redirected.args === undefined
    ? undefined
    : { ...(await resolve(redirected.args)), waited: redirected.waited };
}
