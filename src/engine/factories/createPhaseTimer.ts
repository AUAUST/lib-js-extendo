import { phaseSeparator } from "#engine/constants";
import { readClock } from "#engine/operations/readClock.ts";
import { recordPhase } from "#engine/operations/recordPhase.ts";
import type { PhaseTimer } from "#engine/apis";
import type { PhaseSpan } from "#engine/types";

/**
 * Creates a timer adding up the time spent in each phase across the stretches it
 * times, and recording, once asked, one span per phase: starting with its first
 * stretch, lasting their total, named after the phase, behind `scope` and the
 * phase separator when given.
 *
 * @pure
 */
export function createPhaseTimer(scope?: string): PhaseTimer {
  const spans = new Map<string, PhaseSpan>();

  /** @observing */
  function add(phase: string, start: number) {
    const elapsed = readClock() - start;
    const span = spans.get(phase);

    spans.set(
      phase,
      span === undefined
        ? { start, duration: elapsed }
        : { start: span.start, duration: span.duration + elapsed },
    );
  }

  /** @observing */
  function time<Result>(phase: string, task: () => Result): Result {
    const start = readClock();

    try {
      return task();
    } finally {
      add(phase, start);
    }
  }

  /** @observing */
  async function timeAsync<Result>(
    phase: string,
    task: () => Promise<Result>,
  ): Promise<Result> {
    const start = readClock();

    try {
      return await task();
    } finally {
      add(phase, start);
    }
  }

  /** @effectful */
  function measure() {
    for (const [phase, span] of spans) {
      recordPhase(
        scope === undefined ? phase : `${scope}${phaseSeparator}${phase}`,
        span,
      );
    }

    spans.clear();
  }

  return {
    add,
    time,
    timeAsync,
    measure,
  };
}
