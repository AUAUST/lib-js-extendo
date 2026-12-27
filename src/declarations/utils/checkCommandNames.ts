import { isString } from "@auaust/toolkit";
import { startsWith } from "@auaust/toolkit/string";

/**
 * Checks that routing can match each of `names`, a command's name and aliases,
 * naming in its error the `origin` it loads from, when given.
 *
 * @throws {TypeError} When one is no text, is empty or starts with a dash.
 * @pure
 */
export function checkCommandNames(
  names: readonly unknown[],
  origin?: string,
): void {
  const source = origin === undefined ? "" : `; it loads from ${origin}`;

  for (const name of names) {
    if (!isString(name) || name === "" || startsWith(name, "-")) {
      throw new TypeError(
        `A command is named ${JSON.stringify(name)}, which no argument can match: name it by a text starting with no dash${source}`,
      );
    }
  }
}
