import type { CompletionEntry } from "#entries/types/CompletionEntry.ts";
import type { ProgressEntry } from "#entries/types/ProgressEntry.ts";
import type { ReportContent } from "#entries/types/ReportContent.ts";

/**
 * An entry a printer renders.
 */
export type ReportEntry = ReportContent | CompletionEntry | ProgressEntry;
