import type { CommandLookup } from "#declarations/apis/CommandLookup.ts";
import type { CommandUsageError } from "#declarations/errors/CommandUsageError.ts";
import type {
  ArgumentDeclaration,
  CommandDeclaration,
  CommandPath,
  CommandRemark,
  LoadedDeclarations,
  OptionDeclaration,
  ParsingCommandDeclaration,
} from "#declarations/types";

/**
 * Reads the commands of the running program, sharing with the run whatever
 * it loaded of them.
 */
export interface ProgramInspector extends CommandLookup {
  /**
   * The program's root, the extensions' commands included.
   */
  readonly root: CommandDeclaration;
  /**
   * The options every command but a forwarding one accepts, separators included,
   * in the order of the extensions declaring them.
   */
  readonly options: readonly OptionDeclaration[];
  /**
   * The values given to the extensions' options, by option key.
   */
  readonly values: Readonly<Record<string, unknown>>;
  /**
   * What each extension stating something of `command` states.
   */
  remark(command: CommandDeclaration): readonly CommandRemark[];
  /**
   * The usage error for `name`, which `declaration` at `path` from the program's
   * name does not provide, suggesting the closest name, named in `group` when
   * given, and stating `failure`, what `find` met.
   */
  reject(
    declaration: CommandDeclaration,
    name: string,
    location: {
      path: CommandPath;
      group?: CommandPath;
      failure?: { readonly error: unknown } | undefined;
    },
  ): Promise<CommandUsageError>;
  /**
   * The options and arguments of `declaration` at `path`, the errors of those
   * failing to load apart.
   */
  loadDeclarations(
    declaration: ParsingCommandDeclaration,
    path: CommandPath,
  ): Promise<LoadedDeclarations>;
  /**
   * The choices of `declared`, an option or argument of the command at `path`.
   */
  loadChoices(
    declared: Pick<OptionDeclaration | ArgumentDeclaration, "name" | "choices">,
    path: CommandPath,
  ): Promise<readonly string[] | undefined>;
  /**
   * Loads any lazy value of the command at `path`, once for the run.
   */
  load(lazy: unknown, path: CommandPath): Promise<unknown>;
}
