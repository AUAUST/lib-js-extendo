/**
 * What fails the parts of a run that nothing would end otherwise, for as long
 * as it watches the process.
 */
export interface RunWatch {
  /**
   * Awaits `task`, failing in its place, what it does later unheard, once the
   * process has nothing left to wait for, naming it as `describe` states,
   * or meets an uncaught error or an unhandled rejection. Of several, the
   * earliest fails first.
   */
  guard<Result>(
    task: () => Result,
    describe: () => string,
  ): Promise<Awaited<Result>>;
  /**
   * The uncaught errors met while nothing was guarded, each given once.
   */
  takeErrors(): readonly unknown[];
  /**
   * Leaves later errors to the process.
   *
   * @throws {unknown} The first error not taken.
   */
  stop(): void;
}
