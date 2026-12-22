import { helpAnnotation } from "#extensions/help/operations/helpAnnotation.ts";
import type { Annotation } from "#core";
import type { HelpNotes } from "#extensions/help/types";

/**
 * Writes `notes` as the annotation help reads.
 *
 * @confined
 */
export function helpNotes(notes: HelpNotes): Annotation {
  return helpAnnotation.write(notes);
}
