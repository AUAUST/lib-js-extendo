import type {
  CommandDeclaration,
  CommandLookup,
  CommandUsageError,
  FailureDescriber,
  OptionDeclaration,
} from "#declarations";
import type { PhaseTimer, SourceReader } from "#engine/apis";
import type { ComposedProgram } from "#engine/types/ComposedProgram.ts";
import type { Misspellings } from "#engine/types/Misspellings.ts";

/**
 * How far a program's path resolved, and what every level of it shares.
 */
export interface PathProgress {
  readonly composed: ComposedProgram;
  readonly lookup: CommandLookup;
  readonly reader: SourceReader;
  readonly timer: PhaseTimer;
  /**
   * Whether the command's own `parse` is left out.
   */
  readonly partial: boolean;
  /**
   * The options every command of the path accepts, and the values given to them.
   */
  readonly runOptions: readonly OptionDeclaration[];
  readonly runValues: Map<OptionDeclaration, unknown>;
  readonly errors: CommandUsageError[];
  readonly misspelled: Misspellings;
  readonly names: string[];
  readonly commands: [CommandDeclaration, ...CommandDeclaration[]];
  scenario?: string | undefined;
  describe?: FailureDescriber | undefined;
}
