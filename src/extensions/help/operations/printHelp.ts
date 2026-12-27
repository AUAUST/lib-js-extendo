import {
  getReporter,
  type ProgramInspector,
  type TakeOverRequest,
} from "#declarations";
import { describeFailures } from "#engine";
import { describeHelp } from "#extensions/help/operations/describeHelp.ts";
import { helpEntry } from "#extensions/help/utils/helpEntry.ts";
import { unavailableEntry } from "#extensions/help/utils/unavailableEntry.ts";

/**
 * Prints the help of `target` and the commands under it, then those unavailable
 * and what failed to load.
 */
export async function printHelp(
  inspector: ProgramInspector,
  target: Pick<TakeOverRequest, "path" | "commands">,
): Promise<void> {
  const reporter = getReporter();

  const {
    contract,
    unavailable,
    failures,
  } = await describeHelp(inspector, target);

  reporter.log(helpEntry(contract));

  if (unavailable.length > 0) {
    reporter.info(unavailableEntry(unavailable));
  }

  for (const description of describeFailures(failures)) {
    reporter.warn(description);
  }
}
