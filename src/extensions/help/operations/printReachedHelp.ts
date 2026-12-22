import { getRunContext, type TakeOverRequest } from "#declarations";
import { describeHelp } from "#extensions/help/operations/describeHelp.ts";
import { printHelp } from "#extensions/help/operations/printHelp.ts";
import { readInspector } from "#extensions/help/operations/readInspector.ts";
import { helpEntry } from "#extensions/help/utils/helpEntry.ts";

/**
 * Prints the help of the command `request` reached, its contract alone and as an
 * error when the resolution failed there.
 */
export async function printReachedHelp({
  path,
  commands,
  errors,
}: TakeOverRequest): Promise<void> {
  const inspector = readInspector();

  if (errors.length === 0) {
    return printHelp(inspector, { path, commands });
  }

  const { contract } = await describeHelp(inspector, { path, commands });

  getRunContext().reporter.error(helpEntry(contract));
}
