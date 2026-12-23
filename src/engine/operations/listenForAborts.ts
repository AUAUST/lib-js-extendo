import { copiedSignalWindow } from "#engine/constants";

const abortingSignals = ["SIGHUP", "SIGINT", "SIGTERM"] as const;

// @debt two runs sharing a process each raise the signal they received, so the first one ended cuts short what the other still awaits
/**
 * Listens for the signals ending the process: the first one received aborts the
 * `signal` returned, as the one given does, awaits `end`, then ends the process
 * as it would unheard; a second one, unless a copy of the first, ends it at once.
 *
 * @effectful
 */
export function listenForAborts(
  given: AbortSignal | undefined,
  end: () => Promise<void>,
): {
  signal: AbortSignal;
  /**
   * Leaves later signals unheard, awaiting the end one already received started.
   */
  stopListening(): Promise<void>;
} {
  const controller = new AbortController();

  let ending: Promise<void> | undefined;
  let isEndingAtOnce = false;

  function ignore() {
    for (const aborting of abortingSignals) {
      process.off(aborting, receive);
    }
  }

  function raise(received: NodeJS.Signals) {
    ignore();

    process.kill(process.pid, received);
  }

  async function endBy(received: NodeJS.Signals) {
    try {
      await end();
    } finally {
      raise(received);
    }
  }

  function endAtOnceAfterCopies() {
    setTimeout(() => {
      setImmediate(() => {
        isEndingAtOnce = true;
      });
    }, copiedSignalWindow).unref();
  }

  function receive(received: NodeJS.Signals) {
    if (isEndingAtOnce) {
      return void raise(received);
    }

    if (ending !== undefined) {
      return;
    }

    endAtOnceAfterCopies();

    controller.abort();

    ending = endBy(received);
  }

  async function stopListening() {
    ignore();

    await ending;
  }

  for (const aborting of abortingSignals) {
    process.on(aborting, receive);
  }

  return {
    signal: given === undefined
      ? controller.signal
      : AbortSignal.any([controller.signal, given]),
    stopListening,
  };
}
