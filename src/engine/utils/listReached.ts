import { flatMap } from "@auaust/toolkit/array";

import type { ReachedCommand, RunResolution } from "#engine/types";

/**
 * The command each invocation `resolution` holds leads to.
 *
 * @pure
 */
export function listReached(
  resolution: RunResolution,
): readonly ReachedCommand[] {
  if (resolution.reached !== undefined) {
    return resolution.reached;
  }

  switch (resolution.kind) {
    case "broken": {
      return [];
    }

    case "chain": {
      return flatMap(resolution.invocations, listReached);
    }

    case "invocation": {
      return [{ path: resolution.path, commands: resolution.commands }];
    }

    default: {
      const { path, commands } = resolution.request;

      return [{ path, commands }];
    }
  }
}
