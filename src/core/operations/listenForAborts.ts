const abortingSignals = ["SIGHUP", "SIGINT", "SIGTERM"] as const;

/**
 * Listens for the signals ending the process: the first one received aborts
 * the `signal` returned, as the one given does, then ends the process as
 * it would unheard.
 *
 * @effectful
 */
export function listenForAborts(given: AbortSignal | undefined): {
  signal: AbortSignal;
  stopListening(): void;
} {
  const controller = new AbortController();

  function stopListening() {
    for (const aborting of abortingSignals) {
      process.off(aborting, abort);
    }
  }

  function abort(received: NodeJS.Signals) {
    controller.abort();
    stopListening();

    process.kill(process.pid, received);
  }

  for (const aborting of abortingSignals) {
    process.once(aborting, abort);
  }

  return {
    signal: given === undefined
      ? controller.signal
      : AbortSignal.any([controller.signal, given]),
    stopListening,
  };
}
