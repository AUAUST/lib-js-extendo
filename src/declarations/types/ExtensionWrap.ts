import type { Lazy } from "#declarations/types/Lazy.ts";
import type { WrapRequest } from "#declarations/types/WrapRequest.ts";
import type { Verbosity } from "#reports";

/**
 * When an extension reports on a run once it ends, unless aborted.
 */
export interface ExtensionWrap {
  /**
   * The names of the extension's options that trigger it.
   */
  readonly options: readonly string[];
  /**
   * The verbosity also triggering it when the run ends at it.
   */
  readonly verbosity?: Verbosity;
  /**
   * The engine or what loads it.
   */
  readonly engine: Lazy<
    (request: WrapRequest) => unknown,
    [request: WrapRequest]
  >;
}
