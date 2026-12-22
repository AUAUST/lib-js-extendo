import { defined, freeze } from "@auaust/toolkit/object";

import { deferRejections } from "#core/utils/deferRejections.ts";
import type {
  Annotation,
  CommandAction,
  CommandPath,
  ForwardingCommandDeclaration,
  Lazy,
} from "#core/types";

/**
 * Declares a command passing every argument after its name, options included,
 * to `action`, as they come, such as one forwarding them to another program; it
 * takes no run options of its own.
 *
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
  description?: Lazy<string, [path: CommandPath]>;
  /**
   * What the command states for extensions, as their annotations write it.
   */
  annotations?: readonly Annotation[];
  /**
   * The action or what loads it, receiving every argument after the
   * command's name.
   */
  action: CommandAction<[args: string[]]>;
}): ForwardingCommandDeclaration {
  return freeze({
    kind: "forwarding",
    name,
    aliases: freeze([...aliases]),
    ...defined({ description: deferRejections(description) }),
    annotations: freeze([...annotations]),
    action: deferRejections(action),
  });
}
