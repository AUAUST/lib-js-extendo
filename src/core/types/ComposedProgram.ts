import type { CommandDeclaration } from "#core/types/CommandDeclaration.ts";
import type { ExtensionDeclaration } from "#core/types/ExtensionDeclaration.ts";
import type { ExtensionSplit } from "#core/types/ExtensionSplit.ts";
import type { OptionDeclaration } from "#core/types/OptionDeclaration.ts";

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
}
