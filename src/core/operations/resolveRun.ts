import { composeProgram } from "#core/operations/composeProgram.ts";
import { readCommandMemory } from "#core/operations/readCommandMemory.ts";
import { resolveInvocation } from "#core/operations/resolveInvocation.ts";
import type {
  ProgramDeclaration,
  ResolutionSettings,
  RunResolution,
} from "#core/types";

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

  for (const [{ name }, split] of separators) {
    if (args.includes(`--${name}`)) {
      const { resolveChain } = await import("#core/operations/resolveChain.ts");

      return resolveChain(
        program,
        args,
        { engine: split.engine, options: [...options.keys()] },
        settings,
      );
    }
  }

  return resolveInvocation(program, args, settings);
}
