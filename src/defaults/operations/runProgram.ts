import {
  runProgram as runCoreProgram,
  type ExtensionDeclaration,
  type ProgramDeclaration,
  type RunSettings,
} from "#core";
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
 * Runs `program` as the core does, printing through `output` and with
 * `extensions`, or the default scenarios and extensions, each loaded
 * only when absent.
 */
export async function runProgram(
  program: ProgramDeclaration,
  {
    output,
    extensions,
    ...settings
  }: RunSettings & {
    /**
     * Where the run prints, the default scenarios unless given.
     */
    readonly output?: Output | undefined;
  } = {},
): Promise<void> {
  const [runOutput, runExtensions] = await Promise.all([
    output === undefined ? loadOutput() : output,
    extensions === undefined ? loadExtensions() : extensions,
  ]);

  await runCoreProgram(program, {
    ...settings,
    output: runOutput,
    extensions: runExtensions,
  });
}
