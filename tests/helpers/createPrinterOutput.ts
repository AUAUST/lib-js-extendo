import { scenarioOutput, type Output } from "@auaust/extendo/scenarios";
import type { Printer } from "@auaust/extendo/reports";

export function createPrinterOutput(printer: Printer): Output {
  return scenarioOutput({
    scenarios: { only: () => printer },
    detectors: [() => "only"],
  });
}
