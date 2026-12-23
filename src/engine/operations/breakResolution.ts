import { defined } from "@auaust/toolkit/object";

import { readRunOptions } from "#engine/operations/readRunOptions.ts";
import { recordValues } from "#engine/utils/recordValues.ts";
import type { BrokenResolution, ComposedProgram } from "#engine/types";

type GivenOptions = ReturnType<typeof readRunOptions>;

function readGiven(
  composed: ComposedProgram,
  args: readonly string[],
): GivenOptions {
  try {
    return readRunOptions(composed, args);
  } catch {
    return new Map();
  }
}

/**
 * The resolution of a run `error` broke, holding the options of extensions `args`
 * hold, none when those extensions contradict each other.
 */
export function breakResolution(
  composed: ComposedProgram,
  args: readonly string[],
  error: unknown,
  scenario?: string,
): BrokenResolution {
  const given = readGiven(composed, args);

  return {
    kind: "broken",
    error,
    ...defined({ scenario }),
    given,
    values: recordValues([...composed.options.keys()], given),
  };
}
