import { annotation } from "#core";
import type { ChainNotes } from "#extensions/chain/types";

/**
 * Reads and writes what commands state for chaining.
 *
 * @confined
 */
export const chainAnnotation = annotation<ChainNotes>("chain");
