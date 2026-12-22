import type { Verbosity } from "#reports";

/**
 * The verbosity of a run, as its extensions and consumers settle it.
 */
export interface RunVerbosity {
  /**
   * The verbosity set, else `debug` once enabled, else `default`.
   */
  read(): Verbosity;
  /**
   * Whether it was set or its debug level enabled.
   */
  isSettled(): boolean;
  /**
   * Sets it, over its debug level.
   */
  set(verbosity: Verbosity): void;
  /**
   * Makes it `debug` unless set.
   */
  enableDebug(): void;
}
