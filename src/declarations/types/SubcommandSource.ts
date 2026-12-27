import type { MaybePromise } from "@auaust/toolkit/types";

import type { CommandEntry } from "#declarations/types/CommandEntry.ts";
import type { CommandSource } from "#declarations/types/CommandSource.ts";
import type { Loadable } from "#declarations/types/Loadable.ts";

interface SubcommandList extends ReadonlyArray<SubcommandSource> {}

/**
 * What provides subcommands: a command, a mount, a command source or a list of
 * further sources, or a function loading a list or a command source. A function
 * loads no single command, whose name only a mount gives without loading it.
 */
export type SubcommandSource =
  | MaybePromise<Loadable<CommandEntry | CommandSource | SubcommandList>>
  | (() => MaybePromise<Loadable<CommandSource | SubcommandList>>);
