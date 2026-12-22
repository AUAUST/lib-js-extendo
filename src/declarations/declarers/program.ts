import { freeze } from "@auaust/toolkit/object";

import type {
  CommandDeclaration,
  ProgramDeclaration,
} from "#declarations/types";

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
