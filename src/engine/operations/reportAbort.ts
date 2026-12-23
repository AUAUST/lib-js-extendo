import { describeError } from "#engine/operations/describeError.ts";
import { reportErrorStack } from "#engine/operations/reportErrorStack.ts";
import type { Reporter } from "#reports";

/**
 * Reports how an aborted run ended, `error`, at the debug level alone.
 */
export function reportAbort(error: unknown, reporter: Reporter): void {
  reporter.debug(describeError(error));

  reportErrorStack(error, reporter);
}
