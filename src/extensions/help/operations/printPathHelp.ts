import { findHelpTarget } from "#extensions/help/operations/findHelpTarget.ts";
import { printHelp } from "#extensions/help/operations/printHelp.ts";
import { readInspector } from "#extensions/help/operations/readInspector.ts";

/**
 * Prints the help of the command `names` lead to from the program's root.
 *
 * @throws {CommandUsageError} When they lead to no command.
 */
export async function printPathHelp(names: readonly string[]): Promise<void> {
  const inspector = readInspector();

  await printHelp(inspector, await findHelpTarget(inspector, names));
}
