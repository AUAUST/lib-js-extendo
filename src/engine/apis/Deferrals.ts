/**
 * What a run awaits before it ends.
 */
export interface Deferrals {
  /**
   * Holds `cleanup`, run in the caller's asynchronous context, until `settle`
   * or the disposal of what this returns, whichever comes first, runs it once.
   * `settle` hands `onFailure` what went wrong in it.
   *
   * @throws {Error} Once closed.
   */
  defer(
    cleanup: () => unknown,
    onFailure: (error: unknown) => Promise<void>,
  ): AsyncDisposable;
  /**
   * Runs what is held one by one, the last deferred first, what is deferred
   * meanwhile included, then `last`; calls made while one runs share it, each
   * awaiting the `last` of those before it.
   *
   * @throws {unknown} What an `onFailure` or `last` throws, once nothing is held.
   */
  settle(last?: () => Promise<void>): Promise<void>;
  /**
   * Refuses what is deferred from then on, which nothing would run.
   */
  close(): void;
}
