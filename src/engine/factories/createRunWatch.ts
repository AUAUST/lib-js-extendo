import { noop } from "@auaust/toolkit";
import { pull } from "@auaust/toolkit/array";

import type { RunWatch } from "#engine/apis";

interface Guarded {
  describe(): string;
  interrupt(error: unknown): void;
}

// @debt runs sharing a process each fail on an uncaught error, whichever of them it comes from
/**
 * Starts watching the process for what would end a run unheard, calling `onCrash`
 * with an uncaught error once it fails what the run guards.
 */
export function createRunWatch(onCrash: (error: unknown) => void): RunWatch {
  const guarded: Guarded[] = [];
  const errors: unknown[] = [];

  /** @effectful */
  function failIdle() {
    const earliest = guarded.shift();

    if (earliest === undefined) {
      return;
    }

    earliest.interrupt(
      new Error(
        `${earliest.describe()} never settled: the process has nothing left to wait for`,
      ),
    );

    setImmediate(noop);
  }

  /** @effectful */
  function receive(error: unknown) {
    const earliest = guarded.shift();

    if (earliest === undefined) {
      return void errors.push(error);
    }

    earliest.interrupt(error);

    onCrash(error);
  }

  /** @effectful */
  async function guard<Result>(
    task: () => Result,
    describe: () => string,
  ): Promise<Awaited<Result>> {
    const { promise, reject } = Promise.withResolvers<never>();

    const entry: Guarded = { describe, interrupt: reject };

    guarded.push(entry);

    try {
      return await Promise.race([task(), promise]);
    } finally {
      pull(guarded, entry);
    }
  }

  /** @confined */
  function takeErrors() {
    return errors.splice(0);
  }

  /** @effectful */
  function stop() {
    process.off("beforeExit", failIdle);
    process.off("uncaughtException", receive);

    if (errors.length > 0) {
      throw errors[0];
    }
  }

  process.on("beforeExit", failIdle);
  process.on("uncaughtException", receive);

  return {
    guard,
    takeErrors,
    stop,
  };
}
