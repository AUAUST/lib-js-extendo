import { AsyncLocalStorage } from "node:async_hooks";

import { pull } from "@auaust/toolkit/array";

import type { Deferrals } from "#engine/apis";

interface Deferral {
  end(): Promise<void>;
  onFailure(error: unknown): Promise<void>;
}

/**
 * Creates the deferrals of a run, holding none.
 *
 * @pure
 */
export function createDeferrals(): Deferrals {
  const held: Deferral[] = [];

  let settling: Promise<void> | undefined;
  let closed = false;

  /** @observing */
  function defer(
    cleanup: () => unknown,
    onFailure: (error: unknown) => Promise<void>,
  ): AsyncDisposable {
    if (closed) {
      throw new Error("A cleanup deferred once the run has ended never runs");
    }

    const runCleanup = AsyncLocalStorage.bind(cleanup);

    let ended: Promise<void> | undefined;

    async function run() {
      await runCleanup();
    }

    function end() {
      ended ??= run();

      return ended;
    }

    const deferral: Deferral = { end, onFailure };

    held.push(deferral);

    return {
      async [Symbol.asyncDispose]() {
        try {
          await end();
        } finally {
          pull(held, deferral);
        }
      },
    };
  }

  /** @effectful */
  async function settleHeld(): Promise<void> {
    const last = held.pop();

    if (last === undefined) {
      return;
    }

    try {
      await last.end();
    } catch (error) {
      await last.onFailure(error);
    } finally {
      await settleHeld();
    }
  }

  /** @effectful */
  async function settle(last?: () => Promise<void>) {
    const turn = (settling ?? settleHeld()).finally(last);

    settling = turn;

    try {
      await turn;
    } finally {
      if (settling === turn) {
        settling = undefined;
      }
    }
  }

  /** @confined */
  function close() {
    closed = true;
  }

  return {
    defer,
    settle,
    close,
  };
}
