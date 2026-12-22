import type { CommandPath } from "#core/types/CommandPath.ts";
import type { OptionDeclaration } from "#core/types/OptionDeclaration.ts";
import type { Resolution } from "#core/types/Resolution.ts";

interface ResolvedChain {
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
  /**
   * The options of extensions any invocation gives, applying to the whole run.
   */
  readonly given: ReadonlyMap<OptionDeclaration, unknown>;
  /**
   * The values of the options of extensions, by option key.
   */
  readonly values: Readonly<Record<string, unknown>>;
}

/**
 * What a run's argv resolves to: a single invocation's resolution, or the chain
 * of several an extension split it into.
 */
export type RunResolution = Resolution | ResolvedChain;
