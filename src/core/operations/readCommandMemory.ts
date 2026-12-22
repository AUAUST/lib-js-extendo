import { createCommandMemory } from "#core/factories/createCommandMemory.ts";
import { findRunContext } from "#core/operations/findRunContext.ts";
import type { CommandMemory, RunSlot } from "#core/types";

const memorySlot: RunSlot<CommandMemory> = { create: createCommandMemory };

/**
 * The memory of the commands the current run reads, or a new one outside any run.
 */
export function readCommandMemory(): CommandMemory {
  return findRunContext()?.run.read(memorySlot) ?? createCommandMemory();
}
