import { freeze, hasOwn, keys } from "@auaust/toolkit/object";

import {
  createReporter,
  filterReports,
  type Printer,
  type Reporter,
} from "#reports";
import { defaultDetectors } from "#scenarios/operations/defaultDetectors.ts";
import { defaultScenarios } from "#scenarios/operations/defaultScenarios.ts";
import { detectScenario } from "#scenarios/operations/detectScenario.ts";
import { loadScenarioPrinter } from "#scenarios/operations/loadScenarioPrinter.ts";
import type {
  Output,
  ScenarioDetector,
  ScenarioPrinters,
} from "#scenarios/types";

// @debt a run's total time reads the clock since process start until the run's own timings measure it
function timeCompletions(printer: Printer, readStart: () => number): Printer {
  function print(...[entry, kind]: Parameters<Printer["print"]>) {
    printer.print(
      entry.kind === "completion" && entry.duration === undefined
        ? { ...entry, duration: performance.now() - readStart() }
        : entry,
      kind,
    );
  }

  return { print };
}

/**
 * An output printing for one of `scenarios`: the one a run names, else the one
 * `detectors` resolve once it opens, loading that scenario's printer alone.
 */
export function scenarioOutput({
  scenarios = defaultScenarios,
  detectors = defaultDetectors,
}: {
  /**
   * The scenarios a run may print for, `defaultScenarios` unless given.
   */
  scenarios?: ScenarioPrinters;
  /**
   * Tried in order, the first naming a scenario winning; `defaultDetectors`
   * unless given.
   */
  detectors?: readonly ScenarioDetector[];
} = {}): Output {
  return freeze<Output>({
    scenarios: freeze(keys(scenarios)),
    async open({
      scenario = detectScenario(detectors, scenarios),
      printers: bindings,
      verbosity,
      readStart,
    }) {
      const printer = await loadScenarioPrinter(scenario, {
        scenarios,
        bindings,
      });

      const opened = new Set([printer]);

      function report(target: Printer, start: () => number): Reporter {
        return createReporter(
          timeCompletions(filterReports(target, verbosity), start),
        );
      }

      return {
        reporter: report(printer, readStart),
        print(entry, kind) {
          printer.print(entry, kind);
        },
        async fork(request) {
          if (
            request.printers === undefined ||
            !hasOwn(request.printers, scenario)
          ) {
            return report(printer, request.readStart);
          }

          const bound = await loadScenarioPrinter(scenario, {
            scenarios,
            bindings: request.printers,
          });

          opened.add(bound);

          return report(bound, request.readStart);
        },
        finish() {
          for (const each of opened) {
            each.finish?.();
          }
        },
      };
    },
  });
}
