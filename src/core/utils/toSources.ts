import { isArray } from "@auaust/toolkit";
import { freeze } from "@auaust/toolkit/object";

import { deferRejections } from "#core/utils/deferRejections.ts";

/**
 * The sources `input` holds, itself one or a list of them, their promises
 * failing where they are read.
 *
 * @confined
 */
export function toSources<T>(input: T | readonly T[]): readonly T[];
export function toSources(input: unknown): readonly unknown[] {
  return deferRejections(freeze(isArray(input) ? [...input] : [input]));
}
