import { awaitAll } from "@auaust/toolkit/async";

import { describeDeclared } from "#extensions/help/operations/describeDeclared.ts";
import { describeHelpOption } from "#extensions/help/utils/describeHelpOption.ts";
import type { OptionDeclaration } from "#declarations";
import type { HelpOption, HelpReading } from "#extensions/help/types";

/**
 * What help states of `options`, their texts and choices loaded, `others` being
 * the options that may declare a conflict with them.
 */
export function describeHelpOptions(
  options: readonly OptionDeclaration[],
  others: readonly OptionDeclaration[],
  reading: HelpReading,
): Promise<HelpOption[]> {
  return awaitAll(
    options.map(async (option) => {
      return describeHelpOption(
        option,
        others,
        await describeDeclared(option, reading),
      );
    }),
  );
}
