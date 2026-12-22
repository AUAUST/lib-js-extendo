import { getOwn } from "@auaust/toolkit/object";

import type { Printer } from "#reports";
import type { ScenarioPrinters } from "#scenarios/types";

/**
 * Loads the printer `scenarios` declares for `scenario`.
 *
 * @throws {Error} When it declares none.
 */
export async function loadScenarioPrinter(
  scenario: string,
  scenarios: ScenarioPrinters,
): Promise<Printer> {
  const load = getOwn(scenarios, scenario);

  if (load === undefined) {
    throw new Error(`The scenario ${scenario} has no printer`);
  }

  return load();
}
