import { join } from "@auaust/toolkit/array";

import type { Place } from "#extensions/navigator/types";

/**
 * Names `place` from the program's name.
 *
 * @pure
 */
export function namePlace({ path, commands: [root] }: Place): string {
  return join([root.name, ...path], " ");
}
