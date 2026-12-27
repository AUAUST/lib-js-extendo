import { find } from "@auaust/toolkit/array";

import { reportCommandError } from "#engine/operations/reportCommandError.ts";
import { isCommandUsageError } from "#engine/utils/isCommandUsageError.ts";
import type {
  ExtensionDeclaration,
  FailureDescriber,
  RunContext,
} from "#declarations";
import type { RunVerbosity } from "#engine/apis";
import type { RunFailure, RunSettings } from "#engine/types";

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
 * Sets exit code 1, then hands `error` to the run's failure handler, or reports
 * it without one, once the debug level settles, followed by what failed in
 * describing or explaining it.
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
      return void reporter.error(error.message);
    }

    if (!verbosity.isSettled()) {
      await settleDebug(resolveDebug, context);
    }

    const settings = {
      reporter,
      debug: verbosity.read() === "debug",
      debugVariable,
      debugOption: find(extensions, ({ set }) => {
        return set?.debugOption !== undefined;
      })?.set?.debugOption,
    };

    try {
      reportCommandError(error, {
        ...settings,
        describe,
        explanation: explain?.(error),
      });
    } catch (thrown) {
      reportCommandError(error, settings);
      reportCommandError(thrown, settings);
    }
  }

  process.exitCode = 1;

  await (onError === undefined
    ? report()
    : onError(error, {
        args,
        path,
        reporter,
        report,
      }));
}
