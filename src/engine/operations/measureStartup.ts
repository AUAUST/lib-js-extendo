import type { PerformanceEntry } from "node:perf_hooks";

import { filter } from "@auaust/toolkit/array";

import { runPhases } from "#engine/constants";
import { readClock } from "#engine/operations/readClock.ts";
import { readClockOffset } from "#engine/operations/readClockOffset.ts";
import { readHeldPhases } from "#engine/operations/readHeldPhases.ts";
import { writePhase } from "#engine/operations/writePhase.ts";

/**
 * Times a run's startup phase, from the process's start until now, returning
 * what writes it and each phase the run holds to the performance timeline, then
 * reads them with every entry the timeline gained since.
 *
 * @effectful
 */
export function measureStartup(): () => PerformanceEntry[] {
  const reached = readClock();

  return () => {
    const offset = readClockOffset();
    const started = reached + offset;

    const startup = performance.measure(runPhases.startup, {
      start: 0,
      end: started,
    });

    for (const [name, span] of readHeldPhases()?.splice(0) ?? []) {
      writePhase(name, span, offset);
    }

    const entries = [
      ...performance.getEntriesByType("mark"),
      ...performance.getEntriesByType("measure"),
    ];

    return [
      startup,
      ...filter(entries, ({ startTime }) => startTime >= started),
    ];
  };
}
