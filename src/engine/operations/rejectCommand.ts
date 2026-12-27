import { filter, join } from "@auaust/toolkit/array";

import {
  CommandUsageError,
  type CommandDeclaration,
  type CommandLookup,
  type ProgramInspector,
} from "#declarations";
import { describeFailures } from "#engine/operations/describeFailures.ts";
import { listNames } from "#engine/utils/listNames.ts";
import { suggestName } from "#engine/utils/suggestName.ts";

/**
 * The usage error for `name`, which no subcommand of `declaration` at `path`
 * from the program's name provides, suggesting the closest name it provides,
 * named in `group` when given, followed by the error of each of its loaders and
 * mounts failing to load, `failure`, met looking the name up, first.
 *
 * @throws {TypeError} When two sources of the group that load provide one name,
 * the later not shadowable.
 */
export async function rejectCommand(
  lookup: CommandLookup,
  declaration: CommandDeclaration,
  name: string,
  { path, group, failure }: Parameters<ProgramInspector["reject"]>[2],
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
    filter([...commands, ...unavailable].flatMap(listNames), (known) => {
      return known !== name;
    }),
  );

  return new CommandUsageError(
    join(
      [
        `unknown command '${name}'${group === undefined ? "" : ` in '${join(group, " ")}'`}${suggestion}`,
        ...describeFailures([
          ...(failure === undefined ? [] : [failure.error]),
          ...failures,
        ]),
      ],
      "\n",
    ),
  );
}
