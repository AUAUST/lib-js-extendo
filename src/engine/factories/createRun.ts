import { getOrSet } from "@auaust/toolkit/maplike";

import type { ProgramInspector, Run, RunSlot } from "#declarations";
import type { OwnedRun } from "#engine/apis";

/**
 * Creates a program run reporting through `reporter`, its slots empty until read
 * and its program absent until set.
 *
 * @pure
 */
export function createRun({
  reporter,
  enableDebug,
}: Pick<Run, "reporter" | "enableDebug">): OwnedRun {
  const values = new Map<RunSlot<unknown>, unknown>();

  /** @confined */
  function read<Value>(slot: RunSlot<Value>): Value {
    return getOrSet(values, slot, () => {
      return slot.create(run);
    }) as Value;
  }

  const run: Omit<Run, "program"> & { program?: ProgramInspector } = {
    reporter,
    enableDebug,
    read,
  };

  /** @confined */
  function setProgram(program: ProgramInspector) {
    run.program = program;
  }

  return { run, setProgram };
}
