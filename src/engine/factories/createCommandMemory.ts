import { createSourceReader } from "#engine/factories/createSourceReader.ts";
import type { CommandMemory } from "#engine/types";

/**
 * Creates an empty memory of the commands a run reads.
 *
 * @pure
 */
export function createCommandMemory(): CommandMemory {
  return {
    reader: createSourceReader(),
    composed: new Map(),
    checked: new Map(),
    mounted: new Map(),
    found: new Map(),
  };
}
