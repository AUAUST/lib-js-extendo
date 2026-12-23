import type { PhaseSpan } from "#engine/types";

/**
 * Writes the phase `name`, timed by the run's clock, to the performance timeline,
 * `offset` past that clock.
 *
 * @effectful
 */
export function writePhase(
  name: string,
  { start, duration }: PhaseSpan,
  offset: number,
): void {
  performance.measure(name, { start: start + offset, duration });
}
