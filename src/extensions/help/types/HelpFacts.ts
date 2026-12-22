import type { HelpArgument } from "#extensions/help/types/HelpArgument.ts";
import type { HelpOption } from "#extensions/help/types/HelpOption.ts";

/**
 * What help states of a command at some of its paths, its loaded layers included.
 */
export interface HelpFacts {
  readonly description?: string;
  /**
   * When to consider the command.
   */
  readonly consider?: string;
  readonly aliases: readonly string[];
  readonly arguments: readonly HelpArgument[];
  readonly options: readonly HelpOption[];
  /**
   * The names of its subcommands.
   */
  readonly subcommands: readonly string[];
  /**
   * The text its help states after the rest.
   */
  readonly after?: string;
}
