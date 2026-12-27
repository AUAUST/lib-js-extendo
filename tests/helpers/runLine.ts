import { captureProgram, type CapturedRun } from "@auaust/extendo/testing";
import { split } from "@auaust/toolkit/string";
import type { ProgramDeclaration } from "@auaust/extendo";

export function runLine(
  program: ProgramDeclaration,
  line: string,
): Promise<CapturedRun> {
  return captureProgram(program, split(line, " "));
}
