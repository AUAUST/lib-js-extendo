import type { MaybePromise } from "@auaust/toolkit/types";

import type { RedirectRequest } from "#declarations/types";

/**
 * Finds what a run given no command does instead of failing.
 */
export interface RedirectEngine {
  /**
   * Whether it answers the run, the first extension doing so answering alone;
   * without any, the run fails.
   */
  answers(request: RedirectRequest): MaybePromise<boolean>;
  /**
   * The arguments after the program's name to run as if given, those giving
   * extensions' options included, or `undefined` once the run is over, having
   * succeeded with nothing left to run.
   */
  redirect(
    request: RedirectRequest,
  ): MaybePromise<readonly string[] | undefined>;
}
