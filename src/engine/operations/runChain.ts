import { executeResolution } from "#engine/operations/executeResolution.ts";
import { withRunContext } from "#engine/operations/withRunContext.ts";
import { isFailingExitCode } from "#engine/utils/isFailingExitCode.ts";
import type { ExtensionDeclaration, RunContext } from "#declarations";
import type { RunResolution } from "#engine/types";
import type { OpenOutput } from "#scenarios";

type ChainedInvocation = Extract<
  RunResolution,
  { kind: "chain" }
>["invocations"][number];

function describeStop(position: number, total: number): string {
  const skipped = position + 1 === total
    ? `invocation ${total}`
    : `invocations ${position + 1} to ${total}`;

  return position === total
    ? `invocation ${position} failed`
    : `invocation ${position} failed; ${skipped} did not run`;
}

/**
 * Runs `invocations` in order, each within its own run context over `context`,
 * its progress ending with it, the first aborted, or failing by an error or its
 * exit code, stopping the rest.
 *
 * @throws {unknown} What the failing invocation throws, or the abort's reason.
 */
export async function runChain(
  invocations: readonly ChainedInvocation[],
  {
    session,
    context,
    extensions,
    enter,
  }: {
    session: OpenOutput;
    context: RunContext;
    extensions: readonly ExtensionDeclaration[];
    /**
     * Called before each invocation runs.
     */
    enter(invocation: ChainedInvocation): void;
  },
): Promise<void> {
  const { reporter: runReporter, signal } = context;
  const total = invocations.length;

  for (const [index, invocation] of invocations.entries()) {
    const position = index + 1;

    const started = performance.now();

    const reporter = session.fork({
      readStart: () => started,
    });

    enter(invocation);

    try {
      await withRunContext({ ...context, reporter }, () => {
        return executeResolution(invocation, {
          extensions,
          scope: `invocation ${position}`,
        });
      });

      signal.throwIfAborted();
    } catch (error) {
      if (!signal.aborted) {
        runReporter.warn(describeStop(position, total));
      }

      throw error;
    }

    if (isFailingExitCode(process.exitCode)) {
      return void runReporter.warn(describeStop(position, total));
    }

    reporter.progress?.(null);
  }

  runReporter.complete(`${total} invocations completed`);
}
