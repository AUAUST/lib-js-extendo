import { isArray } from "@auaust/toolkit";

import { freezeInput } from "#declarations/utils/freezeInput.ts";

/**
 * The sources `input` holds, itself one or a list of them, their promises
 * failing where they are read.
 *
 * @confined
 */
export function toSources<T>(input: T | readonly T[]): readonly T[];
export function toSources(input: unknown): readonly unknown[] {
  return freezeInput(isArray(input) ? input : [input]);
}
