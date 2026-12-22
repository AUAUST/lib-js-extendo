import { isString } from "@auaust/toolkit";

import { recordHelpFailure } from "#extensions/help/utils/recordHelpFailure.ts";
import type { HelpReading } from "#extensions/help/types";

/**
 * Loads `text`, the `kind` of a command, recording its error when it fails so
 * one failing text hides no other fact of the help.
 *
 * @effectful
 */
export async function loadHelpText(
  text: unknown,
  reading: HelpReading,
  kind: string,
): Promise<string | undefined> {
  if (text === undefined || isString(text)) {
    return text;
  }

  try {
    const loaded = await reading.inspector.load(text, reading.path);

    if (isString(loaded)) {
      return loaded;
    }

    throw new TypeError("It loads no text");
  } catch (error) {
    recordHelpFailure(reading, kind, error);
  }
}
