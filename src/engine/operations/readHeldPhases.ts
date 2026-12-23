import { findRunContext, type RunSlot } from "#declarations";
import type { PhaseSpan } from "#engine/types";

const phasesSlot: RunSlot<(readonly [name: string, span: PhaseSpan])[]> = {
  create: () => [],
};

/**
 * The phases the current run holds until something reads them, or `undefined`
 * outside any run.
 */
export function readHeldPhases():
  (readonly [name: string, span: PhaseSpan])[] | undefined {
  return findRunContext()?.run.read(phasesSlot);
}
