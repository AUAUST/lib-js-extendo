/**
 * The text a failure report shows for `failure`, a failed run's error or one of
 * its causes, or `undefined` to show its own message.
 */
export type FailureDescriber = (failure: unknown) => string | undefined;
