import { defined, freeze } from "@auaust/toolkit/object";

import { checkCommandNames } from "#declarations/utils/checkCommandNames.ts";
import { deferRejections } from "#declarations/utils/deferRejections.ts";
import type {
  Annotation,
  CommandDeclaration,
  CommandMount,
  Lazy,
} from "#declarations/types";

/**
 * Declares a subcommand loading its declaration only once routing matches its
 * names or its whole group loads, mounted under those names.
 *
 * @throws {TypeError} When routing can match no argument to one of its names.
 * @confined
 */
export function commandMount({
  name,
  aliases = [],
  origin,
  annotations = [],
  check,
  load,
}: {
  /**
   * The name routing matches before any load.
   */
  name: string;
  /**
   * Other names routing matches before any load.
   */
  aliases?: readonly string[];
  /**
   * Where the declaration loads from, named in configuration and load errors.
   */
  origin: string;
  /**
   * What it states for extensions, over what the command it loads states.
   */
  annotations?: readonly Annotation[];
  /**
   * Resolves, before any load, to the reason the command is unavailable, or
   * `undefined` when it is available.
   */
  check?(): Promise<string | undefined>;
  /**
   * Loads the declaration once routing needs it.
   */
  load: Lazy<CommandDeclaration>;
}): CommandMount {
  checkCommandNames([name, ...aliases], origin);

  return freeze({
    kind: "mount",
    name,
    aliases: freeze([...aliases]),
    origin,
    annotations: freeze([...annotations]),
    load: deferRejections(load),
    ...defined({
      check,
    }),
  });
}
