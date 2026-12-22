import { isError } from "@auaust/toolkit/error";

import { describeThrown } from "#engine/operations/describeThrown.ts";
import { joinReportText, type ReportText } from "#entries";
import type { FailureDescriber } from "#declarations";

/**
 * `error`, then a `Caused by:` line per cause `describe` does not skip, each
 * once, each as `describe` states, else its message; a value neither an error
 * nor a string is inspected.
 */
export function describeError(error: unknown): string;
export function describeError(
  error: unknown,
  describe: FailureDescriber | undefined,
): ReportText;
export function describeError(
  error: unknown,
  describe?: FailureDescriber,
): ReportText {
  const lines: ReportText[] = [describe?.(error) ?? describeThrown(error)];
  const seen = new Set<unknown>([error]);

  for (
    let cause = isError(error) ? error.cause : undefined;
    cause !== undefined && !seen.has(cause);
    cause = isError(cause) ? cause.cause : undefined
  ) {
    seen.add(cause);

    const description = describe?.(cause);

    if (description !== null) {
      lines.push(
        joinReportText(
          ["Caused by: ", description ?? describeThrown(cause)],
          "",
        ),
      );
    }
  }

  return joinReportText(lines, "\n");
}
