import { helpAnnotation } from "#extensions/help/declarers/helpAnnotation.ts";
import type { Annotation } from "#declarations";
import type { HelpNotes } from "#extensions/help/types";

/**
 * Writes `notes` as the annotation help reads.
 *
 * @confined
 */
export function helpNotes(notes: HelpNotes): Annotation {
  return helpAnnotation.write(notes);
}
