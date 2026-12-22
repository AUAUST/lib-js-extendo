import type { protocolVersion } from "#declarations/constants";
import type { RunContext } from "#declarations/types/RunContext.ts";

/**
 * The run contexts a program run provides, by protocol version: a shape common
 * to all versions, so a copy of any of them reads which ones a run provides.
 */
export interface ProvidedRunContexts {
  readonly [protocolVersion]?: RunContext;
  readonly [version: number]: unknown;
}
