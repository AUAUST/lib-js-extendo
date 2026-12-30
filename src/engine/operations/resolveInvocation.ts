import { composeProgram } from "#engine/operations/composeProgram.ts";
import { readCommandMemory } from "#engine/operations/readCommandMemory.ts";
import { resolveCommand } from "#engine/operations/resolveCommand.ts";
import type { ProgramDeclaration, Resolution } from "#declarations";
import type { ResolutionSettings } from "#engine/types";

/**
 * Resolves `args`, the arguments after a program's name, to an invocation without
 * loading any action, sharing what the current run read of its commands; each
 * option and argument binds to the command it follows, which must run.
 *
 * @throws {TypeError} When declarations contradict each other.
 * @throws {Error} When a source provides a name after a loader fails, that
 * loader's error; when the mount a name matches fails to load.
 * @throws {unknown} What a failing layer of a command on the path throws, unless
 * an extension takes that command over.
 */
export async function resolveInvocation(
  program: ProgramDeclaration,
  args: readonly string[],
  {
    scope,
    partial,
    ...settings
  }: ResolutionSettings & {
    /**
     * Names the invocation in the measures of its phases.
     */
    readonly scope?: string;
    /**
     * Whether to leave out the command's own `parse`.
     */
    readonly partial?: boolean | undefined;
  },
): Promise<Resolution> {
  const memory = readCommandMemory();

  const composed = await composeProgram(program, settings, memory);

  const [failure] = composed.failures;

  if (failure !== undefined) {
    throw failure.error;
  }

  const resolution = await resolveCommand(composed, args, {
    memory,
    scope,
    partial,
  });

  if (resolution.kind === "broken") {
    throw resolution.error;
  }

  return resolution;
}
