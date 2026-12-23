import {
  completionEntry,
  progressEntry,
  toReportEntry,
  type ProgressCount,
  type Report,
  type ReportData,
  type ReportText,
} from "#entries";
import { readReportText } from "#reports/utils/readReportText.ts";
import type { Printer, Reporter } from "#reports/ports";
import type { ReportKind } from "#reports/types";

/**
 * Creates a reporter handing each report to `printer` as an entry, a progress
 * to its status too.
 *
 * @pure
 */
export function createReporter(printer: Printer): Reporter {
  let progressing: string | undefined;

  function reportAs(kind: Exclude<ReportKind, "complete" | "progress">) {
    return (report: Report, data?: ReportData) => {
      printer.print(toReportEntry(report, data), kind);
    };
  }

  function complete(text: ReportText) {
    printer.print(completionEntry(text), "complete");
  }

  /** @effectful */
  function progress(text: ReportText | null, count?: ProgressCount) {
    const read = text === null ? undefined : readReportText(text);
    const entry = text === null ? null : progressEntry(text, count);

    if (entry !== null && read !== progressing) {
      printer.print(entry, "progress");
    }

    progressing = read;

    printer.status?.(entry);
  }

  return {
    error: reportAs("error"),
    warn: reportAs("warn"),
    info: reportAs("info"),
    log: reportAs("log"),
    debug: reportAs("debug"),
    complete,
    progress,
  };
}
