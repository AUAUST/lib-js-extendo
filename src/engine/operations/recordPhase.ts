import { readClockOffset } from "#engine/operations/readClockOffset.ts";
import { readHeldPhases } from "#engine/operations/readHeldPhases.ts";
import { writePhase } from "#engine/operations/writePhase.ts";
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
    writePhase(name, span, readClockOffset());
  } else {
    held.push([name, span]);
  }
}
