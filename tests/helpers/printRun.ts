import {
  program,
  type CommandDeclaration,
  type ExtensionDeclaration,
} from "@auaust/extendo";
import { captureProgram } from "@auaust/extendo/testing";

export async function printRun(
  root: CommandDeclaration,
  extensions: readonly ExtensionDeclaration[] | undefined,
  ...args: string[]
): Promise<string> {
  const { output } = await captureProgram(
    program({ root }),
    args,
    extensions === undefined ? {} : { extensions },
  );

  return output;
}
