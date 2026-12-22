import type {
  CommandPath,
  ParsingCommandDeclaration,
  SubcommandListing,
  SubcommandMatch,
} from "#declarations/types";

/**
 * Finds and lists the subcommands command groups provide, calling each loader
 * and loading each mount once.
 */
export interface CommandLookup {
  /**
   * The subcommand of `group` at `path` named `name`, from the first source
   * providing it, loading each only once earlier ones miss.
   *
   * @throws {Error} When a later source provides the name after a loader fails,
   * or the mount it matches is unavailable or fails.
   */
  find(
    group: ParsingCommandDeclaration,
    path: CommandPath,
    name: string,
  ): Promise<SubcommandMatch>;
  /**
   * Every subcommand of `group` at `path`, each name from the first source
   * providing it.
   *
   * @throws {TypeError} When two loading sources provide one name, the later not
   * shadowable, or one source provides a name twice.
   */
  list(
    group: ParsingCommandDeclaration,
    path: CommandPath,
  ): Promise<SubcommandListing>;
}
