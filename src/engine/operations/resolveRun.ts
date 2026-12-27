import { includes } from "@auaust/toolkit/array";

import { createProgramInspector } from "#engine/factories/createProgramInspector.ts";
import { breakResolution } from "#engine/operations/breakResolution.ts";
import { composeProgram } from "#engine/operations/composeProgram.ts";
import { readCommandMemory } from "#engine/operations/readCommandMemory.ts";
import { resolveCommand } from "#engine/operations/resolveCommand.ts";
import type {
  ExtensionDeclaration,
  ProgramDeclaration,
  ProgramInspector,
} from "#declarations";
import type {
  CommandMemory,
  ComposedProgram,
  ResolutionSettings,
  RunResolution,
} from "#engine/types";

async function resolveSplit(
  composed: ComposedProgram,
  args: readonly string[],
  memory: CommandMemory,
): Promise<RunResolution> {
  for (const [separator, { engine }] of composed.separators) {
    if (includes(args, `--${separator.name}`)) {
      const {
        resolveChain,
      } = await import("#engine/operations/resolveChain.ts");

      return resolveChain(composed, args, { engine, separator }, memory);
    }
  }

  return resolveCommand(composed, args, { memory });
}

async function resolveComposed(
  composed: ComposedProgram,
  args: readonly string[],
  memory: CommandMemory,
): Promise<RunResolution> {
  const [failure] = composed.failures;

  if (failure !== undefined) {
    return breakResolution(composed, args, failure.error);
  }

  try {
    return await resolveSplit(composed, args, memory);
  } catch (error) {
    return breakResolution(composed, args, error);
  }
}

/**
 * Resolves `args`, the arguments after a program's name, without loading any
 * action, as one invocation or the chain an extension splits them into; an
 * extension that does not compose or split breaks it. `inspector` reads the
 * program as resolved, with the `extensions` that compose.
 */
export async function resolveRun(
  program: ProgramDeclaration,
  args: readonly string[],
  settings: ResolutionSettings,
): Promise<{
  readonly resolution: RunResolution;
  readonly inspector: ProgramInspector;
  readonly extensions: readonly ExtensionDeclaration[];
}> {
  const memory = readCommandMemory();

  const composed = await composeProgram(program, settings, memory);

  const resolution = await resolveComposed(composed, args, memory);

  const { extensions } = composed;

  return {
    resolution,
    extensions,
    inspector: createProgramInspector(composed, {
      memory,
      extensions,
      values: resolution.values,
    }),
  };
}
