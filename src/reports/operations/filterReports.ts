import { reportLevels } from "#reports/constants";
import { isReportShown } from "#reports/utils/isReportShown.ts";
import type { ProgressEntry } from "#entries";
import type { Printer } from "#reports/ports";
import type { Verbosity } from "#reports/types";

/**
 * Wraps `printer` so it receives only the entries `verbosity` shows, read
 * at each entry, and as its status the progress of the default verbosity,
 * which prints none.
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

  function status(progress: ProgressEntry | null) {
    if (progress === null || verbosity() === "default") {
      printer.status?.(progress);
    }
  }

  return { print, status };
}
