import { join } from "@auaust/toolkit/array";
import { isError } from "@auaust/toolkit/error";

import { describeError } from "#core/utils/describeError.ts";
import { stackEntry } from "#entries";
import type { FailureDescriber } from "#core/types";
import type { Reporter } from "#reports";

/**
 * Reports a failed run's error with its causes, led by `explanation` when one is
 * given, each as `describe` states, and followed by how to print its stack unless
 * `debug` is on; with `describe`, its original messages go to the reporter's
 * debug level before its stack.
 */
export function reportCommandError(
  error: unknown,
  {
    reporter,
    debug,
    debugVariable,
    debugOption,
    explanation,
    describe,
  }: {
    reporter: Reporter;
    debug: boolean;
    debugVariable: string;
    /**
     * The option also turning debug on, when the run has one.
     */
    debugOption?: string | undefined;
    explanation?: string | undefined;
    describe?: FailureDescriber | undefined;
  },
): void {
  const described = describeError(error, describe);

  const lines = explanation === undefined
    ? [described]
    : [explanation, `Caused by: ${described}`];

  if (!debug) {
    lines.push(
      debugOption === undefined
        ? `Set ${debugVariable}=1 to print the stack trace`
        : `Run with --${debugOption} or set ${debugVariable}=1 to print the stack trace`,
    );
  }

  reporter.error(join(lines, "\n"));

  if (describe !== undefined) {
    reporter.debug(describeError(error));
  }

  if (isError(error) && error.stack !== undefined) {
    reporter.debug(stackEntry(error.stack));
  }
}
