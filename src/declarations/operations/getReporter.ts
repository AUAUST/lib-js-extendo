import { getRunContext } from "#declarations/operations/getRunContext.ts";
import type { Reporter } from "#reports";

/**
 * The reporter of the program run the caller runs within.
 *
 * @throws {Error} When called outside any program run.
 */
export function getReporter(): Reporter {
  return getRunContext().reporter;
}
