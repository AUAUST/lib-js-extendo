import { isArray } from "@auaust/toolkit";
import { freeze } from "@auaust/toolkit/object";

import { deferRejections } from "#core/utils/deferRejections.ts";

/**
 * Keeps `input`, a lazy input or a list of them copied and frozen, its promises
 * failing where they are read.
 *
 * @confined
 */
export function freezeInput<T>(input: T): T;
export function freezeInput(input: unknown): unknown {
  return deferRejections(isArray(input) ? freeze([...input]) : input);
}
