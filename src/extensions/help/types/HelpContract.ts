import type { HelpListing } from "#extensions/help/types/HelpListing.ts";
import type { HelpOption } from "#extensions/help/types/HelpOption.ts";

/**
 * Everything a program's help states of the commands under a path.
 */
export interface HelpContract {
  readonly program: string;
  /**
   * The options every command but a forwarding one accepts, reserved
   * flags included.
   */
  readonly runOptions: readonly HelpOption[];
  /**
   * How many commands below the path a mount's check reports unavailable.
   */
  readonly unavailable: number;
  readonly listings: readonly HelpListing[];
}
