import { reportLevels } from "#reports/constants";
import { isReportShown } from "#reports/utils/isReportShown.ts";
import type { Printer } from "#reports/ports";
import type { Verbosity } from "#reports/types";

/**
 * Wraps `printer` so it receives only the entries `verbosity` shows,
 * read at each entry.
 *
 * @pure
 */
export function filterReports(
  printer: Printer,
  verbosity: () => Verbosity,
): Printer {
  function print(...[entry, kind]: Parameters<Printer["print"]>) {
    if (isReportShown(reportLevels[kind], verbosity())) {
      printer.print(entry, kind);
    }
  }

  return { print };
}
