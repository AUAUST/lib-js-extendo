import { findRunContext, type RunSlot } from "#declarations";
import { createCommandMemory } from "#engine/factories/createCommandMemory.ts";
import type { CommandMemory } from "#engine/types";

const memorySlot: RunSlot<CommandMemory> = { create: createCommandMemory };

/**
 * The memory of the commands the current run reads, or a new one outside any run.
 */
export function readCommandMemory(): CommandMemory {
  return findRunContext()?.run.read(memorySlot) ?? createCommandMemory();
}
