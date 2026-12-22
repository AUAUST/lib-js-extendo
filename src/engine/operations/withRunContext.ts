import { getRunContexts, type RunContext } from "#declarations";
import { protocolVersion } from "#declarations/constants";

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
