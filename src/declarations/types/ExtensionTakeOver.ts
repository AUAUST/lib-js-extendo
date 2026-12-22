import type { Lazy } from "#declarations/types/Lazy.ts";
import type { TakeOverRequest } from "#declarations/types/TakeOverRequest.ts";

/**
 * When an extension answers a run instead of its command, and what answers.
 */
export interface ExtensionTakeOver {
  /**
   * The names of the extension's options that trigger it.
   */
  readonly options: readonly string[];
  /**
   * Whether it answers a failed resolution, whose usage errors the run
   * then reports.
   */
  answersFailure?(request: TakeOverRequest): boolean;
  /**
   * The engine or what loads it, called within the run context.
   */
  readonly engine: Lazy<
    (request: TakeOverRequest) => unknown,
    [request: TakeOverRequest]
  >;
}
