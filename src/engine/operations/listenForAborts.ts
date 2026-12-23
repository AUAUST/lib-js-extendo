import { copiedSignalWindow } from "#engine/constants";

const abortingSignals = ["SIGHUP", "SIGINT", "SIGTERM"] as const;

// @debt two runs sharing a process each raise the signal they received, so the first one ended cuts short what the other still awaits
/**
 * Listens for the signals ending the process: the first one received aborts
 * the `signal` returned, as the one given does, awaits `end`, then ends the
 * process as it would unheard; a second one, unless a copy of the first, calls
 * `endAtOnce`, then ends it, awaiting nothing.
 *
 * @effectful
 */
export function listenForAborts(
  given: AbortSignal | undefined,
  {
    end,
    endAtOnce,
  }: {
    end(): Promise<void>;
    endAtOnce(): void;
  },
): {
  signal: AbortSignal;
  /**
   * Whether `signal` aborted, by anything but `fail`.
   */
  isAborted(): boolean;
  /**
   * Aborts `signal` for `error`, which fails the run, ending nothing.
   */
  fail(error: unknown): void;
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

  function endAtOnceBy(received: NodeJS.Signals) {
    try {
      endAtOnce();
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
      return void endAtOnceBy(received);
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

  const signal = given === undefined
    ? controller.signal
    : AbortSignal.any([controller.signal, given]);

  let failed = false;

  function isAborted() {
    return signal.aborted && !failed;
  }

  function fail(error: unknown) {
    failed ||= !signal.aborted;

    controller.abort(error);
  }

  for (const aborting of abortingSignals) {
    process.on(aborting, receive);
  }

  return {
    signal,
    isAborted,
    fail,
    stopListening,
  };
}
