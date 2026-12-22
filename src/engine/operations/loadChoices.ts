import { isArray, isString } from "@auaust/toolkit";

import type {
  ArgumentDeclaration,
  CommandPath,
  OptionDeclaration,
} from "#declarations";
import type { SourceReader } from "#engine/apis";

function isStringList(value: unknown): value is readonly string[] {
  return isArray(value) && value.every(isString);
}

/**
 * Loads the choices of `declared`, an option or argument of the command at `path`.
 *
 * @throws {TypeError} When they load as no list of strings.
 */
export async function loadChoices(
  reader: SourceReader,
  {
    name,
    choices,
  }: Pick<OptionDeclaration | ArgumentDeclaration, "name" | "choices">,
  path: CommandPath,
): Promise<readonly string[] | undefined> {
  if (choices === undefined || isStringList(choices)) {
    return choices;
  }

  const loaded = await reader.load(choices, path);

  if (!isStringList(loaded)) {
    throw new TypeError(`The choices of '${name}' load no list of strings`);
  }

  return loaded;
}
