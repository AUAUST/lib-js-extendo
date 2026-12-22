import {
  completionEntry,
  toReportEntry,
  type Report,
  type ReportData,
  type ReportText,
} from "#entries";
import type { Printer, Reporter } from "#reports/ports";
import type { ReportKind } from "#reports/types";

/**
 * Creates a reporter handing each report to `printer` as an entry.
 *
 * @pure
 */
export function createReporter(printer: Printer): Reporter {
  function reportAs(kind: Exclude<ReportKind, "complete">) {
    return (report: Report, data?: ReportData) => {
      printer.print(toReportEntry(report, data), kind);
    };
  }

  function complete(text: ReportText) {
    printer.print(completionEntry(text), "complete");
  }

  return {
    error: reportAs("error"),
    warn: reportAs("warn"),
    info: reportAs("info"),
    log: reportAs("log"),
    debug: reportAs("debug"),
    complete,
  };
}
