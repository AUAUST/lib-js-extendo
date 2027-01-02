import { runProgram, type ProgramDeclaration } from "@auaust/extendo";

import { captureStreams } from "#tests/helpers/captureStreams.ts";

export async function printScenarioHelp(
  declared: ProgramDeclaration,
  scenario: "human" | "json",
  ...args: string[]
): Promise<string> {
  const { stdout } = captureStreams();

  await runProgram(declared, {
    argv: ["node", declared.root.name, ...args, "--output", scenario],
  });

  return stdout();
}
