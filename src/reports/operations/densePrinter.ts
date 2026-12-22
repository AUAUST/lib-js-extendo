import { join } from "@auaust/toolkit/array";

import { renderDenseEntry } from "#reports/utils/renderDenseEntry.ts";
import { selectStream } from "#reports/utils/selectStream.ts";
import type { Printer } from "#reports/ports";

/**
 * Prints each entry as plain, dense text: results and completion lines to stdout,
 * every other report to stderr.
 */
export const densePrinter: Printer = {
  /** @printing */
  print(entry, kind) {
    const lines = renderDenseEntry(entry);

    if (lines.length === 0) {
      return;
    }

    const stream = process[selectStream(kind)];

    stream.write(`${join(lines, "\n")}\n`);
  },
};
