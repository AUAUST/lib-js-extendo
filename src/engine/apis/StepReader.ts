import type { CommandPath, ParsingCommandDeclaration } from "#declarations";
import type { ProvidedStep, Step } from "#engine/types";

/**
 * Reads the entries of command groups from their sources, loading no mount.
 */
export interface StepReader {
  /**
   * The first entry of `group` at `path` named `name`, a shadowed command
   * yielding with its aliases, and the first failure met before it; later
   * sources stay unread.
   */
  locate(
    group: ParsingCommandDeclaration,
    path: CommandPath,
    name: string,
  ): Promise<{
    readonly step?: ProvidedStep;
    readonly failure?: { readonly error: unknown };
  }>;
  /**
   * Every entry and failure of `group` at `path`, in order, sources loading
   * concurrently.
   */
  listSteps(
    group: ParsingCommandDeclaration,
    path: CommandPath,
  ): Promise<readonly Step[]>;
}
