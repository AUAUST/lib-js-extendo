import { join } from "@auaust/toolkit/array";

import {
  CommandUsageError,
  type CommandDeclaration,
  type CommandLookup,
  type CommandPath,
} from "#declarations";
import { describeFailures } from "#engine/operations/describeFailures.ts";
import { listNames } from "#engine/utils/listNames.ts";
import { suggestName } from "#engine/utils/suggestName.ts";

/**
 * The usage error for `name`, which no subcommand of `declaration` at `path`
 * from the program's name provides, suggesting the closest name among those its
 * subcommands and the loaders that load provide, named in `group` when given,
 * followed by the error of each of its loaders and mounts failing to load.
 *
 * @throws {TypeError} When two sources of the group that load provide one name,
 * the later not shadowable.
 */
export async function rejectCommand(
  lookup: CommandLookup,
  declaration: CommandDeclaration,
  name: string,
  { path, group }: { path: CommandPath; group?: CommandPath },
): Promise<CommandUsageError> {
  const { commands, unavailable, failures } = declaration.kind === "parsing"
    ? await lookup.list(declaration, path)
    : {
        commands: [],
        unavailable: [],
        failures: [],
      };

  const suggestion = await suggestName(
    name,
    [...commands, ...unavailable].flatMap(listNames),
  );

  return new CommandUsageError(
    join(
      [
        `unknown command '${name}'${group === undefined ? "" : ` in '${join(group, " ")}'`}${suggestion}`,
        ...describeFailures(failures),
      ],
      "\n",
    ),
  );
}
