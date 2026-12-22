import type { OptionDeclaration } from "#core/types/OptionDeclaration.ts";

/**
 * What one command's tokens yield.
 */
export interface CommandTokens {
  /**
   * The option asking an extension to take over.
   */
  readonly request?: OptionDeclaration;
  /**
   * The name reading paused at, which may be a subcommand's, with the
   * arguments after it.
   */
  readonly candidate?: {
    readonly name: string;
    readonly args: readonly string[];
    /**
     * Reads the name as a positional argument, then the rest if the command
     * has an action.
     */
    readOn(): CommandTokens;
  };
  /**
   * The values given to the command's own options.
   */
  readonly given: ReadonlyMap<OptionDeclaration, unknown>;
  readonly positionals: readonly string[];
  /**
   * Each positional following a list option's separate value, likely meant
   * for that option.
   */
  readonly spilled: readonly {
    readonly value: string;
    readonly option: OptionDeclaration;
  }[];
  /**
   * Whether an option is unknown or separates invocations, so that no name
   * after it routes.
   */
  readonly blocked: boolean;
}
