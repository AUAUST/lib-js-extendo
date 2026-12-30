import { runOffered } from "#defaults/operations/runOffered.ts";
import type { ProgramDeclaration } from "#declarations";
import type { ProgramRunSettings } from "#defaults/types";

/**
 * Runs `program` as the engine it loads does, printing through `output` and
 * with `extensions`, or the default scenarios and extensions, each loaded
 * only when needed.
 */
export async function runProgram(
  program: ProgramDeclaration,
  settings: ProgramRunSettings = {},
): Promise<void> {
  await runOffered(program, settings);
}
