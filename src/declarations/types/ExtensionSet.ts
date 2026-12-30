import type { Lazy } from "#declarations/types/Lazy.ts";
import type { SetRequest } from "#declarations/types/SetRequest.ts";

/**
 * When an extension sets a run's state before its output opens.
 */
export interface ExtensionSet {
  /**
   * The names of the extension's options that trigger it.
   */
  readonly options: readonly string[];
  /**
   * The name of the option setting debug verbosity, which a failure's
   * report tells to give.
   */
  readonly debugOption?: string;
  /**
   * The engine or what loads it, called within the run context, and again for
   * the arguments an extension redirects the run to.
   */
  readonly engine: Lazy<
    (request: SetRequest) => unknown,
    [request: SetRequest]
  >;
}
