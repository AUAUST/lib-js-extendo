import type { PerformanceEntry } from "node:perf_hooks";

import { runPhases } from "#engine/constants";

/**
 * Measures the time from the process's start as a run's startup phase, returning
 * what reads that phase and each one the performance timeline holds since.
 *
 * @effectful
 */
export function measureStartup(): () => PerformanceEntry[] {
  const startup = performance.measure(runPhases.startup);
  const started = performance.now();

  return () => {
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
