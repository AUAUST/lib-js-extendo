import { freeze } from "@auaust/toolkit/object";

import { isCommand } from "#declarations/utils/isCommand.ts";
import type {
  CommandDeclaration,
  ProgramDeclaration,
} from "#declarations/types";

/**
 * Declares a program running `root`.
 *
 * @throws {TypeError} When `root` is no command, a mount included.
 * @pure
 */
export function program({
  root,
}: {
  /**
   * The command or group the program's name runs.
   */
  root: CommandDeclaration;
}): ProgramDeclaration {
  if (!isCommand(root)) {
    throw new TypeError("The root of a program is no command");
  }

  return freeze({
    kind: "program",
    root,
  });
}
