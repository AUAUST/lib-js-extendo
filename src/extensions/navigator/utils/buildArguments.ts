import { flatMap, some } from "@auaust/toolkit/array";
import { startsWith } from "@auaust/toolkit/string";

import type { LoadedDeclarations, OptionDeclaration } from "#declarations";
import type { GivenValues } from "#extensions/navigator/types";

function buildOption(
  { name, type }: OptionDeclaration,
  texts: readonly string[] | undefined,
): readonly string[] {
  if (texts === undefined) {
    return [];
  }

  if (type === "boolean" || texts.length === 0) {
    return [`--${name}`];
  }

  return flatMap(texts, (text) => {
    return text === "" || startsWith(text, "-")
      ? [`--${name}=${text}`]
      : [`--${name}`, text];
  });
}

/**
 * The arguments giving `given` to a command declaring `declared`: its positional
 * ones first, unless one could be taken for an option.
 *
 * @pure
 */
export function buildArguments(
  declared: Pick<LoadedDeclarations, "arguments" | "options">,
  given: GivenValues,
): readonly string[] {
  const positionals = flatMap(declared.arguments, (argument) => {
    return given.get(argument) ?? [];
  });

  const options = flatMap(declared.options, (option) => {
    return buildOption(option, given.get(option));
  });

  return some(positionals, (positional) => startsWith(positional, "-"))
    ? [...options, "--", ...positionals]
    : [...positionals, ...options];
}
