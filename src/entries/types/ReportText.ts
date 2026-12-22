import type { ReportSpan } from "#entries/types/ReportSpan.ts";

/**
 * Reported text: plain, or the spans it joins.
 */
export type ReportText = string | readonly ReportSpan[];
