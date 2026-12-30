import type { CommandPath, Resolution, ResolvedOptions } from "#declarations";
import type { BrokenResolution } from "#engine/types/BrokenResolution.ts";
import type { ReachedCommand } from "#engine/types/ReachedCommand.ts";

interface ResolvedChain extends ResolvedOptions {
  readonly kind: "chain";
  /**
   * The path of the chain's first invocation.
   */
  readonly path: CommandPath;
  /**
   * Each invocation of the chain, in the order it runs.
   */
  readonly invocations: readonly Exclude<Resolution, { kind: "failure" }>[];
  /**
   * The scenario the first invocation's command or a group above it declares.
   */
  readonly scenario?: string;
}

/**
 * What a run's argv resolves to: a single invocation's resolution, the chain of
 * several an extension split it into, or what broke resolving it.
 */
export type RunResolution = (Resolution | ResolvedChain | BrokenResolution) & {
  /**
   * The command each invocation leads to, where the rest does not tell.
   */
  readonly reached?: readonly ReachedCommand[];
};
