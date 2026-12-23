import { freeze } from "@auaust/toolkit/object";

import type {
  CommandDeclaration,
  ProgramInspector,
  SubcommandMatch,
  TakeOverRequest,
} from "#declarations";

/**
 * The command `names` lead to from the program's root, calling only the loaders
 * up to the one providing each name.
 *
 * @throws {CommandUsageError} When no source that loads provides a name, naming
 * the group it was looked up in below the root.
 * @throws {TypeError} When an unknown name's group has two sources that load
 * providing one name, the later not shadowable.
 * @throws {Error} When a source provides a name after a loader fails,
 * that loader's error.
 */
export async function findHelpTarget(
  { root, find, reject }: ProgramInspector,
  names: readonly string[],
): Promise<Pick<TakeOverRequest, "path" | "commands">> {
  const path: string[] = [];
  const commands: [CommandDeclaration, ...CommandDeclaration[]] = [root];

  let declaration: CommandDeclaration = root;

  for (const name of names) {
    const group = freeze([root.name, ...path]);

    const match: SubcommandMatch | undefined = declaration.kind === "parsing"
      ? await find(declaration, group, name)
      : undefined;

    if (match?.kind !== "found") {
      throw await reject(declaration, name, {
        path: group,
        ...(path.length > 0 && { group }),
        ...(match?.kind === "unresolved" && { failure: match.failure }),
      });
    }

    declaration = match.command;

    path.push(declaration.name);
    commands.push(declaration);
  }

  return { path: freeze(path), commands };
}
