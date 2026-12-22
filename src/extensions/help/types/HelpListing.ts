import type { CommandPath } from "#declarations";
import type { HelpFacts } from "#extensions/help/types/HelpFacts.ts";
import type { HelpMount } from "#extensions/help/types/HelpMount.ts";

/**
 * A command listed once for every path mounting it, or sibling groups mounting
 * the same commands as one, its facts shared by every path.
 */
export interface HelpListing extends HelpFacts {
  readonly paths: readonly CommandPath[];
  readonly kind: "group" | "command" | "forwarding";
  /**
   * What follows the path in a call, such as `<id> [options]`.
   */
  readonly usage: string;
  /**
   * What the run's extensions state of the command, their data beside
   * these fields.
   */
  readonly remarks: readonly string[];
  /**
   * Whether the command is plumbing, declared so or below a plumbing command.
   */
  readonly plumbing: boolean;
  /**
   * What only some of its paths have.
   */
  readonly mounts: readonly HelpMount[];
}
