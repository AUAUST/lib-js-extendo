import { recordValues } from "#engine/utils/recordValues.ts";
import type { Resolution } from "#declarations";
import type { PathProgress } from "#engine/types";

/**
 * The values a path's run options were given, and those they take.
 *
 * @pure
 */
export function readPathValues({
  runOptions,
  runValues,
}: PathProgress): Pick<Resolution, "given" | "values"> {
  return {
    given: runValues,
    values: recordValues(runOptions, runValues),
  };
}
