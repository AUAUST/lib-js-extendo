import { isString } from "@auaust/toolkit";

/**
 * Checks that routing can match each of `names`, a command's name and aliases.
 *
 * @throws {TypeError} When one is no text, is empty or starts with a dash.
 * @pure
 */
export function checkCommandNames(names: readonly unknown[]): void {
  for (const name of names) {
    if (!isString(name) || name === "" || name.startsWith("-")) {
      throw new TypeError(
        `A command is named ${JSON.stringify(name)}, which no argument can match: name it by a text starting with no dash`,
      );
    }
  }
}
