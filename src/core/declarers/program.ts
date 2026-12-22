import { freeze } from "@auaust/toolkit/object";

import type { CommandDeclaration, ProgramDeclaration } from "#core/types";

/**
 * Declares a program running `root`.
 *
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
  return freeze({
    kind: "program",
    root,
  });
}
