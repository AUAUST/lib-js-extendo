import type { Annotation } from "#core/types/Annotation.ts";
import type { ArgumentDeclaration } from "#core/types/ArgumentDeclaration.ts";
import type { CommandEntry } from "#core/types/CommandEntry.ts";
import type { CommandPath } from "#core/types/CommandPath.ts";
import type { CommandSource } from "#core/types/CommandSource.ts";
import type { FailureDescriber } from "#core/types/FailureDescriber.ts";
import type { Lazy } from "#core/types/Lazy.ts";
import type { OptionDeclaration } from "#core/types/OptionDeclaration.ts";
import type { Source } from "#core/types/Source.ts";
import type { ScenarioPrinters } from "#scenarios";

/**
 * A command whose arguments and options the core parses, or a group
 * of subcommands.
 */
export interface ParsingCommandDeclaration {
  readonly kind: "parsing";
  readonly name: string;
  readonly aliases: readonly string[];
  readonly description?: Lazy<string, [path: CommandPath]>;
  /**
   * What the command states for extensions, each reading its own.
   */
  readonly annotations: readonly Annotation[];
  readonly arguments: readonly Source<
    ArgumentDeclaration,
    [path: CommandPath]
  >[];
  readonly options: readonly Source<OptionDeclaration, [path: CommandPath]>[];
  /**
   * The group's subcommands, and sources of them, in the order routing tries them.
   */
  readonly subcommands: readonly Source<CommandEntry | CommandSource>[];
  readonly printers?: ScenarioPrinters;
  /**
   * The output scenario a run invoking the command or one below prints for,
   * unless an extension sets one.
   */
  readonly scenario?: string;
  /**
   * Describes the failures of a run invoking the command or one below, unless a
   * command below declares its own.
   */
  readonly describe?: FailureDescriber;
  readonly action?: unknown;
  parse?(...parameters: unknown[]): readonly unknown[];
}
