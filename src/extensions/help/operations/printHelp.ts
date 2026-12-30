import {
  getReporter,
  type ProgramInspector,
  type TakeOverRequest,
} from "#declarations";
import { helpReader } from "#extensions/help/adapters/helpReader.ts";

/**
 * Prints the help of `target` and the commands under it, then those unavailable
 * and what failed to load.
 */
export async function printHelp(
  inspector: ProgramInspector,
  target: Pick<TakeOverRequest, "path" | "commands">,
): Promise<void> {
  const reporter = getReporter();

  for (const { entry, kind } of await helpReader.describe(inspector, target)) {
    reporter[kind](entry);
  }
}
