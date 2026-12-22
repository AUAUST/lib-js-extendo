import { defined, mapValues } from "@auaust/toolkit/object";

import {
  createReporter,
  readReportText,
  renderDenseEntry,
  type Printer,
  type ReportData,
  type ReportEntry,
  type Reporter,
  type ReportKind,
} from "#reports";
import {
  defaultScenarios,
  scenarioOutput,
  type Output,
  type ScenarioPrinters,
} from "#scenarios";

interface ReportedMessage {
  readonly level: ReportKind;
  readonly text: string;
  readonly data: ReportData | undefined;
}

function readData(entry: ReportEntry): ReportData | undefined {
  if (entry.kind !== "line") {
    return;
  }

  const { source, fix } = entry;

  if (source === undefined && fix === undefined) {
    return;
  }

  return {
    ...defined({ source }),
    ...(fix !== undefined && { fix: readReportText(fix) }),
  };
}

export function createTestReporter(): Reporter & {
  readonly printer: Printer;
  readonly output: Output;
  readonly scenarios: ScenarioPrinters;
  readonly entries: readonly ReportEntry[];
  readonly messages: readonly ReportedMessage[];
  readonly warnings: readonly string[];
} {
  const entries: ReportEntry[] = [];
  const messages: ReportedMessage[] = [];
  const warnings: string[] = [];

  const printer: Printer = {
    print(entry, level) {
      entries.push(entry);

      const texts = entry.kind === "line"
        ? [readReportText(entry.text)]
        : renderDenseEntry(entry);

      for (const text of texts) {
        messages.push({
          level,
          text,
          data: readData(entry),
        });

        if (level === "warn") {
          warnings.push(text);
        }
      }
    },
  };

  const scenarios = mapValues(defaultScenarios, () => {
    return () => printer;
  });

  return {
    ...createReporter(printer),
    printer,
    output: scenarioOutput({ scenarios }),
    scenarios,
    entries,
    messages,
    warnings,
  };
}
