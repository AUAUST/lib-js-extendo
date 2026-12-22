import {
  getRunContext,
  type ProgramInspector,
  type TakeOverRequest,
} from "#declarations";
import { describeFailures } from "#engine";
import { describeHelp } from "#extensions/help/operations/describeHelp.ts";
import { helpEntry } from "#extensions/help/utils/helpEntry.ts";
import { unavailableEntry } from "#extensions/help/utils/unavailableEntry.ts";

/**
 * Prints the contract of every command under `target`, then those unavailable
 * and what failed to load.
 */
export async function printHelp(
  inspector: ProgramInspector,
  target: Pick<TakeOverRequest, "path" | "commands">,
): Promise<void> {
  const { reporter } = getRunContext();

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
