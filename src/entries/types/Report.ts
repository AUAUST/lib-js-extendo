import type { ReportContent } from "#entries/types/ReportContent.ts";
import type { ReportText } from "#entries/types/ReportText.ts";

/**
 * What a reporter method takes: an entry, or text it reports as a line.
 */
export type Report = ReportText | ReportContent;
