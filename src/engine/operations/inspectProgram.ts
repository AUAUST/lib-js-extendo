import { createProgramInspector } from "#engine/factories/createProgramInspector.ts";
import { composeProgram } from "#engine/operations/composeProgram.ts";
import { readCommandMemory } from "#engine/operations/readCommandMemory.ts";
import type { ProgramDeclaration, ProgramInspector } from "#declarations";
import type { ResolutionSettings, RunResolution } from "#engine/types";

/**
 * Creates the inspector of `program` as the run resolving `values` composes it.
 */
export async function inspectProgram(
  program: ProgramDeclaration,
  { output, extensions = [] }: ResolutionSettings,
  values: RunResolution["values"],
): Promise<ProgramInspector> {
  const memory = readCommandMemory();

  const composed = await composeProgram(
    program,
    { output, extensions },
    memory,
  );

  return createProgramInspector(composed, {
    memory,
    extensions,
    values,
  });
}
