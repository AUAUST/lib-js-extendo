import { composeProgram } from "#engine/operations/composeProgram.ts";
import { readCommandMemory } from "#engine/operations/readCommandMemory.ts";
import { resolveInvocation } from "#engine/operations/resolveInvocation.ts";
import type { ProgramDeclaration } from "#declarations";
import type { ResolutionSettings, RunResolution } from "#engine/types";

/**
 * Resolves `args`, the arguments after a program's name, without loading any
 * action, as one invocation or, once they hold the separator of an extension
 * splitting runs, as the chain it splits them into.
 */
export async function resolveRun(
  program: ProgramDeclaration,
  args: readonly string[],
  settings: ResolutionSettings,
): Promise<RunResolution> {
  const {
    options,
    separators,
  } = await composeProgram(program, settings, readCommandMemory());

  for (const [separator, split] of separators) {
    if (args.includes(`--${separator.name}`)) {
      const {
        resolveChain,
      } = await import("#engine/operations/resolveChain.ts");

      return resolveChain(
        program,
        args,
        {
          engine: split.engine,
          separator,
          options: [...options.keys()],
        },
        settings,
      );
    }
  }

  return resolveInvocation(program, args, settings);
}
