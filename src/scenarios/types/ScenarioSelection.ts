import type { ScenarioDetector } from "#scenarios/types/ScenarioDetector.ts";
import type { ScenarioPrinters } from "#scenarios/types/ScenarioPrinters.ts";

/**
 * The scenarios to print for, and what picks one of them.
 */
export interface ScenarioSelection {
  /**
   * The scenarios to pick from, `defaultScenarios` unless given.
   */
  scenarios?: ScenarioPrinters;
  /**
   * Tried in order, the first naming a scenario winning; `defaultDetectors`
   * unless given.
   */
  detectors?: readonly ScenarioDetector[];
}
