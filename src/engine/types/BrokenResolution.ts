import type { ResolvedOptions } from "#declarations";

/**
 * A run whose declarations failed to load or contradict each other, with the run
 * options its arguments hold, under which its error prints.
 */
export interface BrokenResolution extends ResolvedOptions {
  readonly kind: "broken";
  readonly path?: undefined;
  readonly error: unknown;
  /**
   * The scenario the last command reached or a group above it declares.
   */
  readonly scenario?: string;
}
