import { defined, freeze } from "@auaust/toolkit/object";

import { checkCommandNames } from "#declarations/utils/checkCommandNames.ts";
import { deferRejections } from "#declarations/utils/deferRejections.ts";
import type {
  Annotation,
  CommandAction,
  ForwardingCommandDeclaration,
  PathLazy,
} from "#declarations/types";

/**
 * Declares a command passing every argument after its name, options included,
 * to `action`, as they come, such as one forwarding them to another program; it
 * takes no run options of its own.
 *
 * @throws {TypeError} When routing can match no argument to one of its names.
 * @confined
 */
export function forwardingCommand({
  name,
  aliases = [],
  description,
  annotations = [],
  action,
}: {
  /**
   * The name routing matches.
   */
  name: string;
  /**
   * Other names routing matches.
   */
  aliases?: readonly string[];
  /**
   * What help states the command does.
   */
  description?: PathLazy<string>;
  /**
   * What the command states for extensions, as their annotations write it.
   */
  annotations?: readonly Annotation[];
  /**
   * The action or what loads it, receiving every argument after the
   * command's name.
   */
  action: CommandAction<[args: readonly string[]]>;
}): ForwardingCommandDeclaration {
  checkCommandNames([name, ...aliases]);

  return freeze({
    kind: "forwarding",
    name,
    aliases: freeze([...aliases]),
    annotations: freeze([...annotations]),
    action: deferRejections(action),
    ...defined({
      description: deferRejections(description),
    }),
  });
}
