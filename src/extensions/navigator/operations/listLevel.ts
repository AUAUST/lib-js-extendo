import { isString } from "@auaust/toolkit";
import { some } from "@auaust/toolkit/array";
import { awaitAll } from "@auaust/toolkit/async";

import { helpReader } from "#extensions/help/adapters/helpReader.ts";
import type { CommandDeclaration, ProgramInspector } from "#declarations";
import type { CommandRow, Level, Place } from "#extensions/navigator/types";

/**
 * Lists what the group at `place` holds, loading no command's options.
 *
 * @throws {TypeError} When two sources of the group provide one name, the later
 * not shadowable, or one source provides a name twice.
 */
export async function listLevel(
  inspector: ProgramInspector,
  { path, commands }: Place,
): Promise<Level> {
  const group = commands.at(-1);

  if (group?.kind !== "parsing") {
    return {
      commands: [],
      unavailable: [],
      failures: [],
    };
  }

  const listing = await inspector.list(group, [inspector.root.name, ...path]);

  const failures = [...listing.failures];

  async function describe(
    { description }: CommandDeclaration,
    commandPath: Place["path"],
  ): Promise<string> {
    try {
      const loaded = await inspector.load(description, commandPath);

      return isString(loaded) ? loaded : "";
    } catch (error) {
      failures.push(error);

      return "";
    }
  }

  const plumbing = some(commands, helpReader.isPlumbing);

  const rows = await awaitAll(
    listing.commands.map(async (command): Promise<CommandRow> => {
      const commandPath = [...path, command.name];

      return {
        kind: "command",
        path: commandPath,
        commands: [...commands, command],
        description: await describe(command, commandPath),
        group: command.kind === "parsing" && command.subcommands.length > 0,
        plumbing: plumbing || helpReader.isPlumbing(command),
      };
    }),
  );

  return {
    commands: rows,
    unavailable: listing.unavailable,
    failures,
  };
}
