import { listGivenOptions } from "#engine/operations/listGivenOptions.ts";
import { readHeldPhases } from "#engine/operations/readHeldPhases.ts";
import { resolveInvocation } from "#engine/operations/resolveInvocation.ts";
import { loadLazy } from "#engine/utils/loadLazy.ts";
import type {
  ExtensionDeclaration,
  ProgramDeclaration,
  ProgramInspector,
  RedirectRequest,
} from "#declarations";
import type { RunResolution } from "#engine/types";
import type { Output } from "#scenarios";

/**
 * Lets the first of `extensions` answering a run that stopped at a group given
 * no command, its only usage error, find what to run instead: the arguments,
 * absent when the run is over, and the milliseconds it took. `undefined`
 * when none answers.
 */
export async function redirectRun(
  resolution: RunResolution,
  {
    program,
    args,
    inspector,
    extensions,
    output,
    scenario,
  }: {
    readonly program: ProgramDeclaration;
    readonly args: readonly string[];
    readonly inspector: ProgramInspector;
    readonly extensions: readonly ExtensionDeclaration[];
    readonly output: Output;
    readonly scenario: string | undefined;
  },
): Promise<
  | { readonly args: readonly string[] | undefined; readonly waited: number }
  | undefined
> {
  if (
    resolution.kind !== "failure" ||
    !resolution.request.unnamed ||
    resolution.errors.length > 1
  ) {
    return;
  }

  const { path, commands } = resolution.request;

  const request: RedirectRequest = {
    path,
    commands,
    args,
    options: listGivenOptions(inspector.options, args),
    scenario,
    async detectScenario() {
      return output.detect?.();
    },
    resolve(redirected, { partial } = {}) {
      return resolveInvocation(program, redirected, {
        output,
        extensions,
        partial,
      });
    },
  };

  for (const { redirect } of extensions) {
    const engine = redirect && (await loadLazy(redirect.engine));

    if (engine !== undefined && (await engine.answers(request))) {
      const started = performance.now();

      const redirected = await engine.redirect(request);

      readHeldPhases()?.splice(0);

      return { args: redirected, waited: performance.now() - started };
    }
  }
}
