import type { ArgumentDeclaration } from "#declarations/types/ArgumentDeclaration.ts";
import type { OptionDeclaration } from "#declarations/types/OptionDeclaration.ts";

/**
 * The options and arguments a command declares, loaded in order.
 */
export interface LoadedDeclarations {
  readonly options: readonly OptionDeclaration[];
  readonly arguments: readonly ArgumentDeclaration[];
  /**
   * The errors of those failing to load.
   */
  readonly failures: {
    readonly options: readonly unknown[];
    readonly arguments: readonly unknown[];
  };
}
