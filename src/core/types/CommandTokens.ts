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
   * The subcommand name the tokens may route to, with the tokens after it.
   */
  readonly candidate?: {
    readonly name: string;
    readonly args: readonly string[];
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
   * Whether an unknown option came before any command name, so the tokens route
   * nowhere, as that option's usage error explains.
   */
  readonly blocked: boolean;
}
