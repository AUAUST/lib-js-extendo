import { expect } from "vitest";

import { defaultExtensions } from "@auaust/extendo/extensions";
import { captureProgram } from "@auaust/extendo/testing";
import type { ExtensionDeclaration, ProgramDeclaration } from "@auaust/extendo";

export async function printHelp(
  declared: ProgramDeclaration,
  args: readonly string[],
  extensions: readonly ExtensionDeclaration[] = defaultExtensions,
): Promise<string> {
  const { output, exitCode } = await captureProgram(declared, args, {
    extensions,
  });

  expect(exitCode).toBe(0);

  return output;
}
