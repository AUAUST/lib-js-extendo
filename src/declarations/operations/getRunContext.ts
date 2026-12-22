import { findRunContext } from "#declarations/operations/findRunContext.ts";
import type { RunContext } from "#declarations/types";

/**
 * The context of the program run the caller runs within.
 *
 * @throws {Error} When called outside any program run.
 */
export function getRunContext(): RunContext {
  const context = findRunContext();

  if (context === undefined) {
    throw new Error("Commands run only within runProgram");
  }

  return context;
}
