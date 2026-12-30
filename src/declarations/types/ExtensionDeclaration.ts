import type { CommandDeclaration } from "#declarations/types/CommandDeclaration.ts";
import type { CommandRemark } from "#declarations/types/CommandRemark.ts";
import type { ExtensionOptions } from "#declarations/types/ExtensionOptions.ts";
import type { ExtensionRedirect } from "#declarations/types/ExtensionRedirect.ts";
import type { ExtensionSet } from "#declarations/types/ExtensionSet.ts";
import type { ExtensionSplit } from "#declarations/types/ExtensionSplit.ts";
import type { ExtensionTakeOver } from "#declarations/types/ExtensionTakeOver.ts";
import type { ExtensionWrap } from "#declarations/types/ExtensionWrap.ts";
import type { SubcommandSource } from "#declarations/types/SubcommandSource.ts";

/**
 * What a run adds to the commands it runs.
 */
export interface ExtensionDeclaration {
  readonly kind: "extension";
  readonly name: string;
  /**
   * The options every command but a forwarding one accepts.
   */
  readonly options: readonly ExtensionOptions[];
  /**
   * The commands the program's root holds when it is a group.
   */
  readonly commands: readonly SubcommandSource[];
  readonly split?: ExtensionSplit;
  readonly set?: ExtensionSet;
  readonly redirect?: ExtensionRedirect;
  readonly takeOver?: ExtensionTakeOver;
  readonly wrap?: ExtensionWrap;
  /**
   * What it states of a command to whatever describes commands.
   */
  remark?(command: CommandDeclaration): CommandRemark;
}
