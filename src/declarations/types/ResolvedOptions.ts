import type { OptionDeclaration } from "#declarations/types/OptionDeclaration.ts";

/**
 * The options of extensions a run's arguments give.
 */
export interface ResolvedOptions {
  /**
   * The options of extensions given at any level of the path, with their values.
   */
  readonly given: ReadonlyMap<OptionDeclaration, unknown>;
  /**
   * The values of the options of extensions, by option key.
   */
  readonly values: Readonly<Record<string, unknown>>;
}
