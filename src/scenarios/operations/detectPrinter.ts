import { defaultDetectors } from "#scenarios/operations/defaultDetectors.ts";
import { defaultScenarios } from "#scenarios/operations/defaultScenarios.ts";
import { detectScenario } from "#scenarios/operations/detectScenario.ts";
import { loadScenarioPrinter } from "#scenarios/operations/loadScenarioPrinter.ts";
import type { Printer } from "#reports";
import type { ScenarioSelection } from "#scenarios/types";

/**
 * Loads the printer of the scenario `detectors` resolve among `scenarios`, for
 * reports outside any program run.
 *
 * @throws {Error} When no detector names a scenario of `scenarios`.
 */
export async function detectPrinter({
  scenarios = defaultScenarios,
  detectors = defaultDetectors,
}: ScenarioSelection = {}): Promise<Printer> {
  return loadScenarioPrinter(
    await detectScenario(detectors, scenarios),
    scenarios,
  );
}
