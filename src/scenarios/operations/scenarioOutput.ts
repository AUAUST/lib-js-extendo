import { freeze, keys } from "@auaust/toolkit/object";

import { createTimedReporter } from "#reports";
import { defaultDetectors } from "#scenarios/operations/defaultDetectors.ts";
import { defaultScenarios } from "#scenarios/operations/defaultScenarios.ts";
import { detectScenario } from "#scenarios/operations/detectScenario.ts";
import { loadScenarioPrinter } from "#scenarios/operations/loadScenarioPrinter.ts";
import type { Output } from "#scenarios/ports";
import type { ScenarioSelection } from "#scenarios/types";

/**
 * An output printing for one of `scenarios`: the one a run names, else the one
 * `detectors` resolve once it opens, loading that scenario's printer alone.
 */
export function scenarioOutput({
  scenarios = defaultScenarios,
  detectors = defaultDetectors,
}: ScenarioSelection = {}): Output {
  return freeze<Output>({
    scenarios: freeze(keys(scenarios)),
    async open({
      scenario = detectScenario(detectors, scenarios),
      verbosity,
      readStart,
    }) {
      const printer = await loadScenarioPrinter(scenario, scenarios);

      return {
        reporter: createTimedReporter(printer, { verbosity, readStart }),
        print(entry, kind) {
          printer.print(entry, kind);
        },
        fork({ readStart: readForkStart }) {
          return createTimedReporter(printer, {
            verbosity,
            readStart: readForkStart,
          });
        },
        finish() {
          printer.finish?.();
        },
      };
    },
  });
}
