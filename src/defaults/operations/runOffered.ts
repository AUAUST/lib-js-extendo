import { awaitAll } from "@auaust/toolkit/async";

import { loadExtensions } from "#defaults/operations/loadExtensions.ts";
import type { ProgramDeclaration } from "#declarations";
import type { ProgramRunSettings } from "#defaults/types";
import type { HandOver } from "#engine";
import type { Output } from "#scenarios";

async function loadOutput(): Promise<Output> {
  const {
    defaultOutput,
  } = await import("#defaults/operations/defaultOutput.ts");

  return defaultOutput();
}

/**
 * Runs `program` as `runProgram` does, unless `handOver` has something
 * else run it.
 */
export async function runOffered(
  program: ProgramDeclaration,
  {
    output,
    extensions,
    ...settings
  }: ProgramRunSettings & { readonly handOver?: HandOver },
): Promise<void> {
  const [engine, runOutput, runExtensions] = await awaitAll([
    import("#engine"),
    output === undefined ? loadOutput() : output,
    loadExtensions(extensions),
  ]);

  await engine.runProgram(program, {
    ...settings,
    output: runOutput,
    extensions: runExtensions,
  });
}
