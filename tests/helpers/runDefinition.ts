import { program, type CommandDeclaration } from "@auaust/extendo";
import { captureProgram, type CapturedRun } from "@auaust/extendo/testing";
import { isError } from "@auaust/toolkit/error";

export async function runDefinition(
  root: CommandDeclaration,
  ...args: string[]
): Promise<CapturedRun> {
  const run = await captureProgram(program({ root }), args);

  if (run.failure !== undefined) {
    throw isError(run.failure)
      ? run.failure
      : new Error("The run threw no error object", { cause: run.failure });
  }

  return run;
}
