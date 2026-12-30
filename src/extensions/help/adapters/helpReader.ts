import { assemble, map } from "@auaust/toolkit/array";

import { describeFailures } from "#engine";
import { lineEntry } from "#entries";
import { describeHelp } from "#extensions/help/operations/describeHelp.ts";
import { helpEntry } from "#extensions/help/utils/helpEntry.ts";
import { isPlumbing } from "#extensions/help/utils/isPlumbing.ts";
import { unavailableEntry } from "#extensions/help/utils/unavailableEntry.ts";
import type { HelpReader } from "#extensions/help/ports";

/**
 * Reads the help the `help` extension prints.
 */
export const helpReader: HelpReader = {
  isPlumbing,
  async describe(inspector, target) {
    const {
      contract,
      unavailable,
      failures,
    } = await describeHelp(inspector, target);

    return assemble(
      [{ entry: helpEntry(contract), kind: "log" as const }],
      unavailable.length > 0 && [
        { entry: unavailableEntry(unavailable), kind: "info" as const },
      ],
      map(describeFailures(failures), (description) => {
        return { entry: lineEntry(description), kind: "warn" as const };
      }),
    );
  },
};
