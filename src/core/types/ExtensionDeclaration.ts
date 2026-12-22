import type { CommandDeclaration } from "#core/types/CommandDeclaration.ts";
import type { CommandEntry } from "#core/types/CommandEntry.ts";
import type { CommandRemark } from "#core/types/CommandRemark.ts";
import type { CommandSource } from "#core/types/CommandSource.ts";
import type { ExtensionOptions } from "#core/types/ExtensionOptions.ts";
import type { ExtensionSet } from "#core/types/ExtensionSet.ts";
import type { ExtensionSplit } from "#core/types/ExtensionSplit.ts";
import type { ExtensionTakeOver } from "#core/types/ExtensionTakeOver.ts";
import type { ExtensionWrap } from "#core/types/ExtensionWrap.ts";
import type { Source } from "#core/types/Source.ts";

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
