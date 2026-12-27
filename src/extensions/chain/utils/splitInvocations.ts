import { last } from "@auaust/toolkit/array";

import { invocationSeparator } from "#extensions/chain/constants";

/**
 * Splits `args` into invocations on each bare `--next` token; a `--` ends the
 * split, the rest of `args`, the `--` included, belonging to the last one.
 *
 * @pure
 */
export function splitInvocations(args: readonly string[]): string[][] {
  const invocations: string[][] = [[]];

  for (const [index, arg] of args.entries()) {
    if (arg === "--") {
      last(invocations)?.push(...args.slice(index));

      break;
    }

    if (arg === invocationSeparator) {
      invocations.push([]);
    } else {
      last(invocations)?.push(arg);
    }
  }

  return invocations;
}
