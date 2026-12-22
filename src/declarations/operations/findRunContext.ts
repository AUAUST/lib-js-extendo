import { join } from "@auaust/toolkit/array";
import { keys } from "@auaust/toolkit/object";

import { protocolVersion } from "#declarations/constants";
import { getRunContexts } from "#declarations/operations/getRunContexts.ts";
import type { RunContext } from "#declarations/types";

/**
 * The context of the program run the caller runs within, whichever copy of the
 * library runs it, or `undefined` outside any run.
 *
 * @throws {Error} When the run provides its context in other protocol
 * versions only.
 */
export function findRunContext(): RunContext | undefined {
  const provided = getRunContexts().getStore();

  if (provided === undefined) {
    return;
  }

  const context = provided[protocolVersion];

  if (context === undefined) {
    throw new Error(
      `The command reads its run context in protocol version ${protocolVersion}, but the program running it provides version ${join(keys(provided), ", ")}: align the versions of the library they resolve`,
    );
  }

  return context;
}
