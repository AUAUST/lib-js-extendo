import { awaitAll } from "@auaust/toolkit/async";

import { loadHelpText } from "#extensions/help/operations/loadHelpText.ts";
import { recordHelpFailure } from "#extensions/help/utils/recordHelpFailure.ts";
import type { ArgumentDeclaration, OptionDeclaration } from "#declarations";
import type { HelpReading } from "#extensions/help/types";

/**
 * Loads what help states of an option or argument beyond its declaration,
 * each failure recorded.
 */
export async function describeDeclared(
  declared: OptionDeclaration | ArgumentDeclaration,
  reading: HelpReading,
): Promise<{
  readonly description: string | undefined;
  readonly choices: readonly string[] | undefined;
}> {
  const [description, choices] = await awaitAll([
    loadHelpText(
      declared.description,
      reading,
      `description of '${declared.name}'`,
    ),
    reading.inspector
      .loadChoices(declared, reading.path)
      .catch((error: unknown) => {
        return void recordHelpFailure(reading, "choices", error);
      }),
  ]);

  return { description, choices };
}
