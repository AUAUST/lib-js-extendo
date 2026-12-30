import { helpReader } from "#extensions/help/adapters/helpReader.ts";
import { defaultScenarios, loadScenarioPrinter } from "#scenarios";
import type { Navigation, Place } from "#extensions/navigator/types";

/**
 * Prints the contract of the command at `place` as help prints it for a person,
 * leaving stdout to the command.
 */
export async function describePlace(
  place: Place,
  { inspector, prompts }: Navigation,
): Promise<void> {
  const reports = await prompts.wait(
    "Loading its contract",
    helpReader.describe(inspector, place),
  );

  const printer = await loadScenarioPrinter("human", defaultScenarios);

  for (const { entry, kind } of reports) {
    printer.print(entry, kind === "log" ? "info" : kind);
  }

  printer.finish?.();
}
