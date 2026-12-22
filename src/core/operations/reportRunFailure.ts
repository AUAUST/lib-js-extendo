import { reportCommandError } from "#core/operations/reportCommandError.ts";
import { isCommandUsageError } from "#core/utils/isCommandUsageError.ts";
import type { RunVerbosity } from "#core/apis";
import type {
  ExtensionDeclaration,
  FailureDescriber,
  RunContext,
  RunFailure,
  RunSettings,
} from "#core/types";

async function settleDebug(
  resolveDebug: RunSettings["resolveDebug"],
  context: RunContext,
): Promise<void> {
  try {
    await resolveDebug?.(context);
  } catch {
    return;
  }
}

/**
 * Hands `error` to the run's failure handler, or reports it without one, once
 * the debug level settles.
 *
 * @effectful
 */
export async function reportRunFailure(
  error: unknown,
  {
    context,
    args,
    path,
    describe,
    verbosity,
    debugVariable,
    extensions,
    handlers: { onError, resolveDebug, explain },
  }: Pick<RunFailure, "args" | "path"> & {
    context: RunContext;
    describe: FailureDescriber | undefined;
    verbosity: RunVerbosity;
    debugVariable: string;
    extensions: readonly ExtensionDeclaration[];
    handlers: Pick<RunSettings, "onError" | "resolveDebug" | "explain">;
  },
): Promise<void> {
  const { reporter } = context;

  async function report(): Promise<void> {
    if (isCommandUsageError(error)) {
      process.exitCode = 1;

      return void reporter.error(error.message);
    }

    if (!verbosity.isSettled()) {
      await settleDebug(resolveDebug, context);
    }

    process.exitCode = 1;

    reportCommandError(error, {
      reporter,
      debug: verbosity.read() === "debug",
      debugVariable,
      debugOption: extensions.find(({ set }) => {
        return set?.debugOption !== undefined;
      })?.set?.debugOption,
      describe,
      explanation: explain?.(error),
    });
  }

  await (onError === undefined
    ? report()
    : onError(error, {
        args,
        path,
        reporter,
        report,
      }));
}
