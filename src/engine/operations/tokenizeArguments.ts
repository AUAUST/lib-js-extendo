import type { ParseArgsOptionsConfig } from "node:util";

import { map } from "@auaust/toolkit/array";
import { defined, record } from "@auaust/toolkit/object";
import { startsWith } from "@auaust/toolkit/string";

import type { OptionDeclaration } from "#declarations";
import type { ParseToken } from "#engine/types";

function createParseConfig(
  known: ReadonlyMap<string, OptionDeclaration>,
): ParseArgsOptionsConfig {
  return record(
    [...known.values()].map(({ name, type, short }) => {
      return [name, defined({ type, short })];
    }),
  );
}

/**
 * `token` without the `=` between a short flag and its value, which Node
 * keeps in the value.
 *
 * @pure
 */
function dropShortSeparator(token: ParseToken): ParseToken {
  return token.kind === "option" &&
    token.inlineValue === true &&
    !startsWith(token.rawName, "--") &&
    startsWith(token.value, "=")
    ? { ...token, value: token.value.slice(1) }
    : token;
}

/**
 * Splits `args` into tokens, an option outside `known` taking no separate value.
 *
 * @effectful
 */
export function tokenizeArguments(
  args: readonly string[],
  known: ReadonlyMap<string, OptionDeclaration>,
): readonly ParseToken[] {
  const { parseArgs } = process.getBuiltinModule("node:util");

  const { tokens } = parseArgs({
    args: [...args],
    options: createParseConfig(known),
    strict: false,
    allowPositionals: true,
    tokens: true,
  });

  return map(tokens, dropShortSeparator);
}
