import { assemble, join, map } from "@auaust/toolkit/array";

import { describeArgumentUsage } from "#engine/utils/describeArgumentUsage.ts";
import type { ArgumentDeclaration, CommandDeclaration } from "#declarations";

/**
 * Describes what a command takes after its name as usage text, such as
 * `<count> [options]`, `declared` being its loaded arguments.
 *
 * @pure
 */
export function describeCommandUsage(
  declaration: CommandDeclaration,
  declared: readonly ArgumentDeclaration[],
): string {
  if (declaration.kind === "forwarding") {
    return "[arguments...]";
  }

  return join(
    assemble(
      declaration.subcommands.length !== 0 && [
        declaration.action === undefined ? "<command>" : "[command]",
      ],
      map(declared, describeArgumentUsage),
      declaration.options.length > 0 && ["[options]"],
    ),
    " ",
  );
}
