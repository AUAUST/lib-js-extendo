import { createReporter } from "#reports/operations/createReporter.ts";
import { densePrinter } from "#reports/operations/densePrinter.ts";
import { filterReports } from "#reports/operations/filterReports.ts";
import type { Reporter } from "#reports/ports";
import type { Verbosity } from "#reports/types";

/**
 * Creates a reporter printing through `densePrinter` the reports
 * `verbosity` shows.
 *
 * @pure
 */
export function createConsoleReporter({
  verbosity = () => "default",
}: { verbosity?(): Verbosity } = {}): Reporter {
  return createReporter(filterReports(densePrinter, verbosity));
}
