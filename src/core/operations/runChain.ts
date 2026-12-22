import { executeResolution } from "#core/operations/executeResolution.ts";
import { withRunContext } from "#core/operations/withRunContext.ts";
import { isFailingExitCode } from "#core/utils/isFailingExitCode.ts";
import { readPrinters } from "#core/utils/readPrinters.ts";
import type {
  ExtensionDeclaration,
  RunContext,
  RunResolution,
} from "#core/types";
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
 * the first aborted, or failing by an error or its exit code, stopping the rest.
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

  const segments = await Promise.all(
    invocations.map(async (invocation) => {
      let started = performance.now();

      const reporter = await session.fork({
        printers: readPrinters(invocation),
        readStart: () => started,
      });

      return {
        invocation,
        reporter,
        start() {
          started = performance.now();
        },
      };
    }),
  );

  for (const [index, { invocation, reporter, start }] of segments.entries()) {
    const position = index + 1;

    start();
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
  }

  runReporter.complete(`${total} invocations completed`);
}
