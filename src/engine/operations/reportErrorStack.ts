import { isError } from "@auaust/toolkit/error";

import { stackEntry } from "#entries";
import type { Reporter } from "#reports";

/**
 * Reports the stack of `error`, when it has one, at the reporter's debug level.
 */
export function reportErrorStack(error: unknown, reporter: Reporter): void {
  if (isError(error) && error.stack !== undefined) {
    reporter.debug(stackEntry(error.stack));
  }
}
