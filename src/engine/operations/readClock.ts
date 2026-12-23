/**
 * The milliseconds since the process started, close to `performance.now()`, whose
 * first read loads what every run would wait for.
 *
 * @observing
 */
export function readClock(): number {
  return process.uptime() * 1000;
}
