import { createProgramInspector } from "#engine/factories/createProgramInspector.ts";
import { composeProgram } from "#engine/operations/composeProgram.ts";
import { readCommandMemory } from "#engine/operations/readCommandMemory.ts";
import { resolveCommand } from "#engine/operations/resolveCommand.ts";
import type { ProgramDeclaration, ProgramInspector } from "#declarations";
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
    if (args.includes(`--${separator.name}`)) {
      const {
        resolveChain,
      } = await import("#engine/operations/resolveChain.ts");

      return resolveChain(composed, args, { engine, separator }, memory);
    }
  }

  return resolveCommand(composed, args, { memory });
}

/**
 * Resolves `args`, the arguments after a program's name, without loading any
 * action, as one invocation or, once they hold the separator of an extension
 * splitting runs, as the chain it splits them into; `inspector` reads the
 * program as it resolved.
 */
export async function resolveRun(
  program: ProgramDeclaration,
  args: readonly string[],
  settings: ResolutionSettings,
): Promise<{
  readonly resolution: RunResolution;
  readonly inspector: ProgramInspector;
}> {
  const memory = readCommandMemory();

  const composed = await composeProgram(program, settings, memory);

  const resolution = await resolveSplit(composed, args, memory);

  return {
    resolution,
    inspector: createProgramInspector(composed, {
      memory,
      extensions: settings.extensions ?? [],
      values: resolution.values,
    }),
  };
}
