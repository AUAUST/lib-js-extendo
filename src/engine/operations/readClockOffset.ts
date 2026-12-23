import { readClock } from "#engine/operations/readClock.ts";

/**
 * What to add to a time read from the run's clock to place it on the
 * performance timeline.
 *
 * @observing
 */
export function readClockOffset(): number {
  return performance.now() - readClock();
}
