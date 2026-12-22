import { command, type CommandDeclaration } from "#core";
import { runDefinition } from "#tests/helpers/runDefinition.ts";

export function runCommand(
  name: string,
  declaration: CommandDeclaration,
  ...args: string[]
): ReturnType<typeof runDefinition> {
  return runDefinition(
    command({ name: "program", subcommands: [declaration] }),
    name,
    ...args,
  );
}
