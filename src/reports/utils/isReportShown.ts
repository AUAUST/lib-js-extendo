import { verbosityLevels } from "#reports/constants";
import type { ReportLevel, Verbosity } from "#reports/types";

/** @pure */
export function isReportShown(level: ReportLevel, verbosity: Verbosity) {
  return verbosityLevels.indexOf(level) <= verbosityLevels.indexOf(verbosity);
}
