import type { HelpListing } from "#extensions/help/types/HelpListing.ts";
import type { HelpOption } from "#extensions/help/types/HelpOption.ts";

/**
 * What a reader sees of a help's contract, which machines get whole.
 */
export interface HelpOutline {
  /**
   * Whether the help is that of the program's root.
   */
  readonly isRoot: boolean;
  /**
   * The run options, without their conflicts with options no listing prints.
   */
  readonly runOptions: readonly HelpOption[];
  /**
   * The command named, then its direct subcommands, in full.
   */
  readonly direct: readonly HelpListing[];
  /**
   * The commands at deeper paths only, holding just what choosing one takes:
   * their usage names their arguments and marks that they have options.
   */
  readonly deeper: readonly HelpListing[];
}
