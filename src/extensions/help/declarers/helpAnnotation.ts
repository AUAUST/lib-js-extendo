import { annotation } from "#declarations";
import type { HelpNotes } from "#extensions/help/types";

/**
 * Reads and writes what commands state for help.
 *
 * @confined
 */
export const helpAnnotation = annotation<HelpNotes>("help");
