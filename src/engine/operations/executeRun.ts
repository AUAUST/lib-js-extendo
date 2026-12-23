import { executeResolution } from "#engine/operations/executeResolution.ts";
import type {
  ExtensionDeclaration,
  Resolution,
  RunContext,
} from "#declarations";
import type { RunResolution } from "#engine/types";
import type { OpenOutput } from "#scenarios";

/**
 * Executes what a run resolved to within the caller's run context, loading what
 * runs a chain only for one.
 *
 * @throws {unknown} What broke resolving the run, or what its resolution, or the
 * chain's failing one, throws.
 */
export async function executeRun(
  resolution: RunResolution,
  settings: {
    session: OpenOutput;
    context: RunContext;
    extensions: readonly ExtensionDeclaration[];
    /**
     * Called before each resolution executes.
     */
    enter(invocation: Resolution): void;
  },
): Promise<void> {
  if (resolution.kind === "broken") {
    throw resolution.error;
  }

  if (resolution.kind !== "chain") {
    settings.enter(resolution);

    return executeResolution(resolution, { extensions: settings.extensions });
  }

  const { runChain } = await import("#engine/operations/runChain.ts");

  await runChain(resolution.invocations, settings);
}
