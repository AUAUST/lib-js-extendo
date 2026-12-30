import type { Place } from "#extensions/navigator/types";

/**
 * The group holding `place`, or `undefined` at the program's root.
 *
 * @pure
 */
export function leavePlace({ path, commands }: Place): Place | undefined {
  const [root, ...below] = commands;

  return below.length === 0
    ? undefined
    : { path: path.slice(0, -1), commands: [root, ...below.slice(0, -1)] };
}
