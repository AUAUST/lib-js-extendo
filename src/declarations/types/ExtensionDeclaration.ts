import type { CommandDeclaration } from "#declarations/types/CommandDeclaration.ts";
import type { CommandEntry } from "#declarations/types/CommandEntry.ts";
import type { CommandRemark } from "#declarations/types/CommandRemark.ts";
import type { CommandSource } from "#declarations/types/CommandSource.ts";
import type { ExtensionOptions } from "#declarations/types/ExtensionOptions.ts";
import type { ExtensionSet } from "#declarations/types/ExtensionSet.ts";
import type { ExtensionSplit } from "#declarations/types/ExtensionSplit.ts";
import type { ExtensionTakeOver } from "#declarations/types/ExtensionTakeOver.ts";
import type { ExtensionWrap } from "#declarations/types/ExtensionWrap.ts";
import type { Source } from "#declarations/types/Source.ts";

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
  readonly commands: readonly Source<CommandEntry | CommandSource>[];
  readonly split?: ExtensionSplit;
  readonly set?: ExtensionSet;
  readonly takeOver?: ExtensionTakeOver;
  readonly wrap?: ExtensionWrap;
  /**
   * What it states of a command to whatever describes commands.
   */
  remark?(command: CommandDeclaration): CommandRemark;
}
