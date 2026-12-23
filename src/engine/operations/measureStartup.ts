import type { PerformanceEntry } from "node:perf_hooks";

import { runPhases } from "#engine/constants";
import { readHeldPhases } from "#engine/operations/readHeldPhases.ts";

/**
 * Times a run's startup phase, from the process's start until now, returning
 * what writes it and each phase the run holds to the performance timeline, then
 * reads them with every entry the timeline gained since.
 *
 * @effectful
 */
export function measureStartup(): () => PerformanceEntry[] {
  const started = performance.now();

  return () => {
    const startup = performance.measure(runPhases.startup, {
      start: 0,
      end: started,
    });

    for (const [name, span] of readHeldPhases()?.splice(0) ?? []) {
      performance.measure(name, { ...span });
    }

    const entries = [
      ...performance.getEntriesByType("mark"),
      ...performance.getEntriesByType("measure"),
    ];

    return [
      startup,
      ...entries.filter(({ startTime }) => startTime >= started),
    ];
  };
}
