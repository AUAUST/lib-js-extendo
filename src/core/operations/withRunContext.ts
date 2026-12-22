import { protocolVersion } from "#core/constants";
import { getRunContexts } from "#core/operations/getRunContexts.ts";
import type { RunContext } from "#core/types";

/**
 * Calls `callback` within `context`, which every copy of the library sharing
 * this one's protocol version reads until the callback settles.
 */
export function withRunContext<Result>(
  context: RunContext,
  callback: () => Result,
): Result {
  return getRunContexts().run({ [protocolVersion]: context }, callback);
}
