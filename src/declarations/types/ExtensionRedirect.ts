import type { RedirectEngine } from "#declarations/ports";
import type { Lazy } from "#declarations/types/Lazy.ts";

/**
 * How an extension answers a run stopping at a group given no command, its
 * arguments otherwise valid. It answers once, before the run's output opens: the
 * arguments it answers resolve anew, and fail as given ones do.
 */
export interface ExtensionRedirect {
  /**
   * What answers, loaded once such a run stops, whether it then answers or not.
   */
  readonly engine: Lazy<RedirectEngine>;
}
