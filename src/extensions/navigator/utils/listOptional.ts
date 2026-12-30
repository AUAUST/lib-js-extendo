import { filter, findIndex } from "@auaust/toolkit/array";

import { isRequired } from "#extensions/navigator/utils/isRequired.ts";
import type { LoadedDeclarations } from "#declarations";
import type { Declared, GivenValues } from "#extensions/navigator/types";

/**
 * The arguments and options the command may do without, an argument only once
 * those before it are given.
 *
 * @pure
 */
export function listOptional(
  { arguments: positionals, options }: LoadedDeclarations,
  given: GivenValues,
): readonly Declared[] {
  const missing = findIndex(positionals, (argument) => !given.has(argument));

  const reachable = missing === -1
    ? positionals
    : positionals.slice(0, missing + 1);

  return filter([...reachable, ...options], (each) => !isRequired(each));
}
