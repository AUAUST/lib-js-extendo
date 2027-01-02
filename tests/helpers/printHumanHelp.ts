import { stripVTControlCharacters } from "node:util";

import type { ProgramDeclaration } from "@auaust/extendo";

import { printScenarioHelp } from "#tests/helpers/printScenarioHelp.ts";
import { stubTerminal } from "#tests/helpers/stubTerminal.ts";

export async function printHumanHelp(
  declared: ProgramDeclaration,
  ...args: string[]
): Promise<string> {
  stubTerminal(60);

  return stripVTControlCharacters(
    await printScenarioHelp(declared, "human", ...args),
  );
}
