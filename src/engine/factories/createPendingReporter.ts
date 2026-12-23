import {
  toReportEntry,
  type ProgressCount,
  type Report,
  type ReportData,
  type ReportText,
} from "#entries";
import type { PendingReporter } from "#engine/apis";
import type { Reporter, ReportKind } from "#reports";

/**
 * Creates a reporter holding its reports until `settle` gives the one they replay
 * on, in order, and every later report goes to.
 *
 * @pure
 */
export function createPendingReporter(): PendingReporter {
  const pending: ((reporter: Reporter) => void)[] = [];

  let target: Reporter | undefined;

  /** @effectful */
  function send(report: (reporter: Reporter) => void) {
    if (target === undefined) {
      pending.push(report);
    } else {
      report(target);
    }
  }

  function createReport(kind: Exclude<ReportKind, "complete" | "progress">) {
    return (report: Report, data?: ReportData) => {
      const entry = toReportEntry(report, data);

      send((reporter) => {
        reporter[kind](entry);
      });
    };
  }

  /** @effectful */
  function complete(text: ReportText) {
    send((reporter) => {
      reporter.complete(text);
    });
  }

  /** @effectful */
  function progress(text: ReportText | null, count?: ProgressCount) {
    send((reporter) => {
      reporter.progress?.(text, count);
    });
  }

  /** @effectful */
  function settle(reporter: Reporter) {
    target = reporter;

    for (const report of pending.splice(0)) {
      report(reporter);
    }
  }

  /** @confined */
  function isHolding() {
    return pending.length > 0;
  }

  return {
    reporter: {
      error: createReport("error"),
      warn: createReport("warn"),
      info: createReport("info"),
      log: createReport("log"),
      debug: createReport("debug"),
      complete,
      progress,
    },
    settle,
    isHolding,
  };
}
