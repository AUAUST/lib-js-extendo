import { readHeldPhases } from "#engine/operations/readHeldPhases.ts";
import type { PhaseSpan } from "#engine/types";

/**
 * Holds the phase `name` for the current run, or writes it to the performance
 * timeline outside any run.
 *
 * @effectful
 */
export function recordPhase(name: string, span: PhaseSpan): void {
  const held = readHeldPhases();

  if (held === undefined) {
    performance.measure(name, { ...span });
  } else {
    held.push([name, span]);
  }
}
