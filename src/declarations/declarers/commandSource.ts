import { defined, freeze } from "@auaust/toolkit/object";
import type { MaybePromise } from "@auaust/toolkit/types";

import { freezeInput } from "#declarations/utils/freezeInput.ts";
import type { CommandEntry, CommandSource, Source } from "#declarations/types";

/**
 * Declares commands a group takes together, read only once routing reaches them.
 *
 * @confined
 */
export function commandSource({
  commands,
  shadowable = false,
  label,
  find,
}: {
  /**
   * The commands, mounts and further sources provided.
   */
  commands: Source<CommandEntry | CommandSource>;
  /**
   * Whether its names that an earlier subcommand or source of the group provides
   * yield, instead of failing as a configuration error.
   */
  shadowable?: boolean;
  /**
   * Names the source in errors, as in `the <label> loader`.
   */
  label?: string;
  /**
   * Answers for the command a name or alias names without listing the others.
   */
  find?(name: string): MaybePromise<CommandEntry | undefined>;
}): CommandSource {
  return freeze({
    kind: "source",
    commands: freezeInput(commands),
    shadowable,
    ...defined({
      label,
      find,
    }),
  });
}
