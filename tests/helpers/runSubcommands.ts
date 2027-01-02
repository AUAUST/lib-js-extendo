import { command, program, type SubcommandSource } from "@auaust/extendo";
import { captureProgram, type CapturedRun } from "@auaust/extendo/testing";

export function runSubcommands(
  subcommands: readonly SubcommandSource[],
  ...args: string[]
): Promise<CapturedRun> {
  return captureProgram(
    program({ root: command({ name: "program", subcommands }) }),
    args,
  );
}
