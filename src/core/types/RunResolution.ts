import type { CommandPath } from "#core/types/CommandPath.ts";
import type { Resolution } from "#core/types/Resolution.ts";
import type { ResolvedOptions } from "#core/types/ResolvedOptions.ts";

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
 * What a run's argv resolves to: a single invocation's resolution, or the chain
 * of several an extension split it into.
 */
export type RunResolution = Resolution | ResolvedChain;
