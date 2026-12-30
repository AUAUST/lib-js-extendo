import { freeze, keys } from "@auaust/toolkit/object";

import { createTimedReporter } from "#reports";
import { defaultDetectors } from "#scenarios/operations/defaultDetectors.ts";
import { defaultScenarios } from "#scenarios/operations/defaultScenarios.ts";
import { detectScenario } from "#scenarios/operations/detectScenario.ts";
import { loadScenarioPrinter } from "#scenarios/operations/loadScenarioPrinter.ts";
import type { OpenOutput, Output } from "#scenarios/ports";
import type { ScenarioSelection } from "#scenarios/types";

/**
 * An output printing for one of `scenarios`: the one a run names, else the one
 * `detectors` resolve once it opens, loading that scenario's printer alone.
 */
export function scenarioOutput({
  scenarios = defaultScenarios,
  detectors = defaultDetectors,
}: ScenarioSelection = {}): Output {
  function detect() {
    return detectScenario(detectors, scenarios);
  }

  return freeze<Output>({
    scenarios: freeze(keys(scenarios)),
    detect,
    async open({ scenario: named, verbosity, readStart }) {
      const scenario = named ?? (await detect());

      const printer = await loadScenarioPrinter(scenario, scenarios);

      function fork(request: Parameters<OpenOutput["fork"]>[0]) {
        return createTimedReporter(printer, {
          verbosity,
          readStart: request.readStart,
        });
      }

      return {
        reporter: fork({ readStart }),
        print(entry, kind) {
          printer.print(entry, kind);
        },
        fork,
        finish() {
          printer.finish?.();
        },
      };
    },
  });
}
