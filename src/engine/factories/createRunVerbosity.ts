import type { RunVerbosity } from "#engine/apis";
import type { Verbosity } from "#reports";

/**
 * Creates the verbosity of a run, its debug level enabled from the start
 * with `debug`.
 *
 * @pure
 */
export function createRunVerbosity(debug: boolean): RunVerbosity {
  let chosen: Verbosity | undefined;

  let unset: Verbosity = debug ? "debug" : "default";

  /** @observing */
  function read() {
    return chosen ?? unset;
  }

  /** @observing */
  function isSettled() {
    return chosen !== undefined || unset === "debug";
  }

  /** @confined */
  function set(verbosity: Verbosity) {
    chosen = verbosity;
  }

  /** @confined */
  function enableDebug() {
    unset = "debug";
  }

  return {
    read,
    isSettled,
    set,
    enableDebug,
  };
}
