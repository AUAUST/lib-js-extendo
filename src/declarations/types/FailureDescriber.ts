import type { ReportText } from "#entries";

/**
 * The text shown for `failure`, a run's error or one of its causes; `undefined`
 * shows its message, as `null` does for the error, leaving out a cause.
 */
export type FailureDescriber = (
  failure: unknown,
) => ReportText | null | undefined;
