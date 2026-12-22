/**
 * Adds up the time spent in each phase across the stretches it times.
 */
export interface PhaseTimer {
  /**
   * Adds the time since `start`, read from `performance.now()`, to `phase`.
   */
  add(phase: string, start: number): void;
  /**
   * Runs `task`, adding its duration to `phase`.
   */
  time<Result>(phase: string, task: () => Result): Result;
  /**
   * Awaits `task`, adding its duration to `phase`.
   */
  timeAsync<Result>(
    phase: string,
    task: () => Promise<Result>,
  ): Promise<Result>;
  /**
   * Records one performance measure per phase timed since the last call,
   * then forgets them.
   */
  measure(): void;
}
