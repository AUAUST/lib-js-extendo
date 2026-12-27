import type {
  CommandEntry,
  CommandPath,
  ParsingCommandDeclaration,
} from "#declarations";
import type { ProvidedStep, RepeatedStep } from "#engine/types";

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
   * Every entry of `group` at `path` but the shadowed ones, in order, those of
   * extensions last, sources loading concurrently; `repeats` tells the entries
   * providing a name another does, `failures` why sources failed to load.
   */
  list(
    group: ParsingCommandDeclaration,
    path: CommandPath,
  ): Promise<{
    readonly entries: readonly CommandEntry[];
    readonly repeats: readonly RepeatedStep[];
    readonly failures: readonly unknown[];
  }>;
}
