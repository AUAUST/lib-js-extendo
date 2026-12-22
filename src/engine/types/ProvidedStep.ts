import type { CommandEntry } from "#declarations";
import type { Origin } from "#engine/types/Origin.ts";

/**
 * An entry a group provides, read from its origin.
 */
export interface ProvidedStep {
  readonly kind: "entry";
  readonly entry: CommandEntry;
  readonly origin: Origin;
}
