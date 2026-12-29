import { isString } from "@auaust/toolkit";

import type { CommandPath } from "#declarations";
import type { CommandMemory } from "#engine/types";

/**
 * @throws {TypeError} When the description of `described` loads no text.
 * @throws {unknown} What it fails to load with.
 */
export async function checkDescription(
  {
    kind,
    name,
    description,
  }: {
    readonly kind: string;
    readonly name: string;
    readonly description?: unknown;
  },
  path: CommandPath,
  reader: CommandMemory["reader"],
): Promise<void> {
  if (description === undefined || isString(description)) {
    return;
  }

  if (!isString(await reader.load(description, path))) {
    throw new TypeError(
      `The description of the '${name}' ${kind === "option" || kind === "argument" ? kind : "command"} loads no text`,
    );
  }
}
