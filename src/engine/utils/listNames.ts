import type { CommandEntry } from "#declarations";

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
