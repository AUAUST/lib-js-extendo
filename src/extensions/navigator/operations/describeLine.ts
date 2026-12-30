import { equals, join, map } from "@auaust/toolkit/array";

import { readTypedLead } from "#extensions/navigator/operations/readTypedLead.ts";
import { quoteArgument } from "#extensions/navigator/utils/quoteArgument.ts";

/**
 * The shell line running `program` on `args` from where a person started
 * it on `given`.
 */
export function describeLine(
  program: string,
  args: readonly string[],
  given: readonly string[],
): string {
  const { words, held } = readTypedLead(program, given);

  const line = equals(args.slice(0, held), given.slice(0, held))
    ? [...words, ...args.slice(held)]
    : [program, ...args];

  return join(map(line, quoteArgument), " ");
}
