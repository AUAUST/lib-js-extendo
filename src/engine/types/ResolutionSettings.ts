import type { ExtensionDeclaration } from "#declarations";
import type { Output } from "#scenarios";

/**
 * What a run resolves its arguments with besides its program.
 */
export interface ResolutionSettings {
  /**
   * Its scenarios are those extensions may offer, as `--output` does.
   */
  readonly output: Pick<Output, "scenarios">;
  readonly extensions?: readonly ExtensionDeclaration[] | undefined;
}
