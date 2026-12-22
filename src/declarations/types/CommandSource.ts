import type { MaybePromise } from "@auaust/toolkit/types";

import type { CommandEntry } from "#declarations/types/CommandEntry.ts";
import type { Source } from "#declarations/types/Source.ts";

/**
 * Commands a group takes together, under one label and shadowing rule.
 */
export interface CommandSource {
  readonly kind: "source";
  readonly commands: Source<CommandEntry | CommandSource>;
  /**
   * Whether its names that an earlier subcommand or source provides yield,
   * instead of failing as a configuration error.
   */
  readonly shadowable: boolean;
  /**
   * Names it in errors, as in `the <label> loader`; without one, its position
   * among the group's subcommands does.
   */
  readonly label?: string;
  /**
   * Answers for the command a name or alias names without listing the others;
   * without it, routing reads `commands`.
   */
  find?(name: string): MaybePromise<CommandEntry | undefined>;
}
