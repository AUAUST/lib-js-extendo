import { awaitAll } from "@auaust/toolkit/async";

import type { ExtensionDeclaration, ProgramDeclaration } from "#declarations";
import type { ProgramRunSettings } from "#defaults/types";
import type { Output } from "#scenarios";

async function loadOutput(): Promise<Output> {
  const {
    defaultOutput,
  } = await import("#defaults/operations/defaultOutput.ts");

  return defaultOutput();
}

async function loadExtensions(): Promise<readonly ExtensionDeclaration[]> {
  const { defaultExtensions } = await import("#extensions");

  return defaultExtensions;
}

/**
 * Runs `program` as the engine it loads does, printing through `output` and
 * with `extensions`, or the default scenarios and extensions, each loaded
 * only when absent.
 */
export async function runProgram(
  program: ProgramDeclaration,
  { output, extensions, ...settings }: ProgramRunSettings = {},
): Promise<void> {
  const [engine, runOutput, runExtensions] = await awaitAll([
    import("#engine"),
    output === undefined ? loadOutput() : output,
    extensions === undefined ? loadExtensions() : extensions,
  ]);

  await engine.runProgram(program, {
    ...settings,
    output: runOutput,
    extensions: runExtensions,
  });
}
