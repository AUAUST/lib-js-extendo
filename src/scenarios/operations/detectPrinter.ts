import { defaultDetectors } from "#scenarios/operations/defaultDetectors.ts";
import { defaultScenarios } from "#scenarios/operations/defaultScenarios.ts";
import { detectScenario } from "#scenarios/operations/detectScenario.ts";
import { loadScenarioPrinter } from "#scenarios/operations/loadScenarioPrinter.ts";
import type { Printer } from "#reports";
import type { ScenarioDetector, ScenarioPrinters } from "#scenarios/types";

/**
 * Loads the printer of the scenario `detectors` resolve among `scenarios`, for
 * reports outside any program run.
 *
 * @throws {Error} When no detector names a scenario of `scenarios`.
 */
export function detectPrinter({
  scenarios = defaultScenarios,
  detectors = defaultDetectors,
}: {
  /**
   * The scenarios to pick from, `defaultScenarios` unless given.
   */
  scenarios?: ScenarioPrinters;
  /**
   * Tried in order, the first naming a scenario winning; `defaultDetectors`
   * unless given.
   */
  detectors?: readonly ScenarioDetector[];
} = {}): Promise<Printer> {
  return loadScenarioPrinter(detectScenario(detectors, scenarios), {
    scenarios,
  });
}
