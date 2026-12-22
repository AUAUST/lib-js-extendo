import type { CommandEntry } from "#core/types";

/**
 * The name and aliases of a subcommand.
 *
 * @pure
 */
export function listNames({
  name,
  aliases,
}: Pick<CommandEntry, "name" | "aliases">): readonly string[] {
  return [name, ...aliases];
}
