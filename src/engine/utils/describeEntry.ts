import { join } from "@auaust/toolkit/array";

import type { CommandEntry, CommandPath } from "#declarations";

/**
 * Names the command `entry` provides to the group at `path` in an error.
 *
 * @pure
 */
export function describeEntry(
  { name }: Pick<CommandEntry, "name">,
  path: CommandPath,
): string {
  return `The '${name}' command of '${join(path, " ")}'`;
}
