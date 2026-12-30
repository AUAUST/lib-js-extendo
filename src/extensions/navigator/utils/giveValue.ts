import { includes } from "@auaust/toolkit/array";

import { isAsked } from "#extensions/navigator/utils/isAsked.ts";
import type { LoadedDeclarations } from "#declarations";
import type { Declared, GivenValues } from "#extensions/navigator/types";

/**
 * `given` with `texts` given to `declared`; without them, or with none where it
 * takes some, it is left out, the arguments after it too.
 *
 * @pure
 */
export function giveValue(
  { arguments: positionals }: LoadedDeclarations,
  given: GivenValues,
  declared: Declared,
  texts: readonly string[] | undefined,
): GivenValues {
  if (texts !== undefined && (texts.length > 0 || !isAsked(declared))) {
    return new Map([...given, [declared, texts]]);
  }

  const dropped: readonly Declared[] = declared.kind === "argument"
    ? positionals.slice(positionals.indexOf(declared))
    : [declared];

  return new Map([...given].filter(([each]) => !includes(dropped, each)));
}
