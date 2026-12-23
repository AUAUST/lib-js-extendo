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
   * meanwhile included; calls made while one runs share it.
   *
   * @throws {unknown} What an `onFailure` throws, once nothing is held.
   */
  settle(): Promise<void>;

  /**
   * Refuses what is deferred from then on, which nothing would run.
   */
  close(): void;
}
