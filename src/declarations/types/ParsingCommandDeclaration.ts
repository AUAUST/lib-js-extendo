import type { Annotation } from "#declarations/types/Annotation.ts";
import type { ArgumentDeclaration } from "#declarations/types/ArgumentDeclaration.ts";
import type { CommandEntry } from "#declarations/types/CommandEntry.ts";
import type { CommandPath } from "#declarations/types/CommandPath.ts";
import type { CommandSource } from "#declarations/types/CommandSource.ts";
import type { FailureDescriber } from "#declarations/types/FailureDescriber.ts";
import type { OptionDeclaration } from "#declarations/types/OptionDeclaration.ts";
import type { PathLazy } from "#declarations/types/PathLazy.ts";
import type { Source } from "#declarations/types/Source.ts";

/**
 * A command whose arguments and options the engine parses, or a group
 * of subcommands.
 */
export interface ParsingCommandDeclaration {
  readonly kind: "parsing";
  readonly name: string;
  readonly aliases: readonly string[];
  readonly description?: PathLazy<string>;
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
