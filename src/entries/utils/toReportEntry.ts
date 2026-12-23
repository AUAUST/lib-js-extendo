import { isArray, isObject, isString } from "@auaust/toolkit";
import { isError } from "@auaust/toolkit/error";
import { get } from "@auaust/toolkit/object";

import { lineEntry } from "#entries/utils/lineEntry.ts";
import type { Report, ReportContent, ReportData } from "#entries/types";

function describeValue(value: unknown): string {
  return isObject(value) ? "an object without a kind" : String(value);
}

/**
 * The entry `report` states: itself, or a line of its text that `data` details.
 *
 * @throws {TypeError} When it is neither text nor an entry, its cause `report`
 * when that is an error.
 * @pure
 */
export function toReportEntry(
  report: Report,
  data?: ReportData,
): ReportContent {
  if (isString(report) || isArray(report)) {
    return lineEntry(report, data);
  }

  if (isError(report)) {
    throw new TypeError("A report takes text or an entry, not an error", {
      cause: report,
    });
  }

  if (!isString(get(report, "kind"))) {
    throw new TypeError(
      `A report takes text or an entry, not ${describeValue(report)}`,
    );
  }

  return report;
}
