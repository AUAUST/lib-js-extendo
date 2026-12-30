import { equals, join, map } from "@auaust/toolkit/array";

import type { CommandPath, RedirectRequest } from "#declarations";

/**
 * Why `args` do not run the command at `path`, as the usage errors of a run given
 * them state, one per line; none when they do.
 *
 * @throws {unknown} What breaks resolving them.
 */
export async function refuseArguments(
  request: RedirectRequest,
  path: CommandPath,
  args: readonly string[],
): Promise<readonly string[]> {
  const resolution = await request.resolve([...path, ...args]);

  if (resolution.kind === "failure") {
    return map(resolution.errors, ({ message }) => message);
  }

  return resolution.kind === "invocation" && equals(resolution.path, path)
    ? []
    : [
        `these arguments run '${join(resolution.path, " ")}' instead, an argument naming a command of the group`,
      ];
}
