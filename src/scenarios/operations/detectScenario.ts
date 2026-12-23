import { join } from "@auaust/toolkit/array";
import { hasOwn, keys } from "@auaust/toolkit/object";

import type { ScenarioDetector, ScenarioPrinters } from "#scenarios/types";

/**
 * The first scenario of `scenarios` one of `detectors` names, tried in order.
 *
 * @throws {Error} When no detector names a scenario of `scenarios`.
 */
export async function detectScenario(
  detectors: readonly ScenarioDetector[],
  scenarios: ScenarioPrinters,
): Promise<string> {
  for (const detect of detectors) {
    const scenario = await detect();

    if (scenario !== undefined && hasOwn(scenarios, scenario)) {
      return scenario;
    }
  }

  throw new Error(
    `No detector names one of the declared scenarios: ${join(keys(scenarios), ", ")}`,
  );
}
