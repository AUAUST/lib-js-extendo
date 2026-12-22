import { isArray } from "@auaust/toolkit";
import { equals } from "@auaust/toolkit/array";

/**
 * Whether a run option's `value` is the one given earlier in the run, two lists
 * comparing by their items.
 *
 * @pure
 */
export function agreesInRun(value: unknown, previous: unknown): boolean {
  return isArray(value) && isArray(previous)
    ? equals(value, previous)
    : value === previous;
}
