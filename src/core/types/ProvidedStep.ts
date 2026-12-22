import type { CommandEntry } from "#core/types/CommandEntry.ts";
import type { Origin } from "#core/types/Origin.ts";

/**
 * An entry a group provides, read from its origin.
 */
export interface ProvidedStep {
  readonly kind: "entry";
  readonly entry: CommandEntry;
  readonly origin: Origin;
}
