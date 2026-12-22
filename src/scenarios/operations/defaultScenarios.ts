import { densePrinter } from "#reports/adapters/densePrinter.ts";
import type { ScenarioPrinters } from "#scenarios/types";

/**
 * The default scenarios: `agent` printing dense text, `human` rich text and `json`
 * one JSON line per entry, each printer loaded only when its scenario resolves.
 */
export const defaultScenarios: ScenarioPrinters = {
  agent: () => densePrinter,
  async human() {
    const {
      createRichPrinter,
    } = await import("#reports/adapters/createRichPrinter.ts");

    return createRichPrinter();
  },
  async json() {
    const { jsonPrinter } = await import("#reports/adapters/jsonPrinter.ts");

    return jsonPrinter;
  },
};
