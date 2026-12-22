import { chainAnnotation } from "#extensions/chain/operations/chainAnnotation.ts";
import type { Annotation } from "#core";
import type { ChainNotes } from "#extensions/chain/types";

/**
 * Writes `notes` as the annotation chaining reads.
 *
 * @confined
 */
export function chainNotes(notes: ChainNotes): Annotation {
  return chainAnnotation.write(notes);
}
