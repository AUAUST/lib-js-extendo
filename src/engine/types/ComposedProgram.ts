import type {
  CommandDeclaration,
  ExtensionDeclaration,
  ExtensionSplit,
  OptionDeclaration,
} from "#declarations";

/**
 * A program with what the extensions of its run add.
 */
export interface ComposedProgram {
  /**
   * The program's root, a reserved source per extension adding commands
   * after its own.
   */
  readonly root: CommandDeclaration;
  /**
   * The extension declaring each option it adds to every command.
   */
  readonly options: ReadonlyMap<OptionDeclaration, ExtensionDeclaration>;
  /**
   * The options triggering a take over.
   */
  readonly triggers: ReadonlySet<OptionDeclaration>;
  /**
   * The options whose bare flag separates invocations, with what splits on it.
   */
  readonly separators: ReadonlyMap<OptionDeclaration, ExtensionSplit>;
  /**
   * The extensions that compose, in order: the only ones taking part in the run.
   */
  readonly extensions: readonly ExtensionDeclaration[];
  /**
   * What each extension that does not compose fails with, and its position among
   * those of the run, from 1.
   */
  readonly failures: readonly {
    readonly position: number;
    readonly error: unknown;
  }[];
}
