import { runPhases } from "#engine/constants";
import { createCommandLookup } from "#engine/factories/createCommandLookup.ts";
import type { PhaseTimer } from "#engine/apis";
import type {
  CommandMemory,
  ComposedProgram,
  PathProgress,
} from "#engine/types";

/**
 * The progress of a path of which only the program's root is known.
 */
export function startPath(
  composed: ComposedProgram,
  memory: CommandMemory,
  timer: PhaseTimer,
  partial: boolean,
): PathProgress {
  return {
    composed,
    lookup: createCommandLookup(memory, (load) => {
      return timer.timeAsync(runPhases.sources, load);
    }),
    reader: memory.reader,
    timer,
    partial,
    runOptions: [...composed.options.keys()],
    runValues: new Map(),
    errors: [],
    misspelled: new Map(),
    names: [],
    commands: [composed.root],
  };
}
