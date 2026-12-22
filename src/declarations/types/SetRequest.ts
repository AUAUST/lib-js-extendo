import type { Verbosity } from "#reports";

/**
 * What an extension may set of a run, and the values it was given.
 */
export interface SetRequest {
  /**
   * The values of the extensions' options, by option key.
   */
  readonly values: Readonly<Record<string, unknown>>;
  /**
   * Sets the run's verbosity, over its debug variable and `enableDebug`.
   */
  setVerbosity(verbosity: Verbosity): void;
  /**
   * Sets the scenario the run prints for, over the one its command declares.
   */
  setScenario(scenario: string): void;
}
