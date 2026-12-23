import { createReporter } from "#reports/operations/createReporter.ts";
import { filterReports } from "#reports/operations/filterReports.ts";
import type { ProgressEntry } from "#entries";
import type { Printer, Reporter } from "#reports/ports";
import type { Verbosity } from "#reports/types";

/**
 * Creates a reporter handing `printer` the reports `verbosity` shows, each
 * completion stating the time since `readStart` unless it holds a duration.
 *
 * @pure
 */
export function createTimedReporter(
  printer: Printer,
  {
    verbosity,
    readStart,
  }: {
    verbosity(): Verbosity;
    readStart(): number;
  },
): Reporter {
  /** @effectful */
  function print(...[entry, kind]: Parameters<Printer["print"]>) {
    printer.print(
      entry.kind === "completion" && entry.duration === undefined
        ? { ...entry, duration: performance.now() - readStart() }
        : entry,
      kind,
    );
  }

  /** @effectful */
  function status(progress: ProgressEntry | null) {
    printer.status?.(progress);
  }

  return createReporter(filterReports({ print, status }, verbosity));
}
