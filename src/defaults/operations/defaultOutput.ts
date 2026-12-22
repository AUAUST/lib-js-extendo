import { scenarioOutput, type Output } from "#scenarios";

/**
 * The output of a run given none, printing for the default scenarios.
 */
export function defaultOutput(): Output {
  return scenarioOutput();
}
