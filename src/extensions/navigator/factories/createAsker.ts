import { once } from "node:events";

import { isSymbol, noop } from "@auaust/toolkit";

import { NavigatorLeft } from "#extensions/navigator/errors/NavigatorLeft.ts";
import type { Asker } from "#extensions/navigator/apis";
import type { PromptStreams } from "#extensions/navigator/types";

const signalWait = 1000;

/**
 * Creates what runs prompts over `input` and `output`, for a run aborting
 * with `signal`.
 */
export function createAsker({ input, output, signal }: PromptStreams): Asker {
  /**
   * Interrupts the run as Ctrl-C does outside a prompt, keeping the process busy
   * until the signal arrives.
   *
   * @effectful
   */
  async function interrupt() {
    const aborted = once(signal, "abort");
    const waiting = setInterval(noop, signalWait);

    process.kill(process.pid, "SIGINT");

    try {
      await aborted;
    } finally {
      clearInterval(waiting);
    }
  }

  /** @effectful */
  async function ask<Answer>(
    prompt: (
      streams: PromptStreams,
      fail: (error: unknown) => void,
    ) => Promise<Answer | symbol>,
  ): Promise<Answer | undefined> {
    signal.throwIfAborted();

    const closing = new AbortController();

    let ended: "interrupted" | "left" | undefined;
    let failure: { readonly error: unknown } | undefined;

    function close() {
      closing.abort();
    }

    function leave() {
      ended ??= "left";

      close();
    }

    function read(_text: unknown, key: { name?: string; ctrl?: boolean }) {
      if (key.ctrl === true && key.name === "c") {
        ended = "interrupted";
      } else if (key.ctrl === true && key.name === "d") {
        queueMicrotask(leave);
      }
    }

    function fail(error: unknown) {
      failure ??= { error };

      close();
    }

    signal.addEventListener("abort", close);
    input.on("keypress", read);
    input.on("end", leave);

    try {
      const answer = await prompt(
        {
          input,
          output,
          signal: closing.signal,
        },
        fail,
      );

      if (!isSymbol(answer)) {
        return answer;
      }
    } finally {
      signal.removeEventListener("abort", close);
      input.off("keypress", read);
      input.off("end", leave);
    }

    if (failure !== undefined) {
      throw failure.error;
    }

    if (ended === "interrupted" && !signal.aborted) {
      await interrupt();
    }

    signal.throwIfAborted();

    if (ended === "left") {
      throw new NavigatorLeft();
    }
  }

  return { ask };
}
