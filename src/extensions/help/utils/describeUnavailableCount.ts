import { flatMap, join, some } from "@auaust/toolkit/array";

import { readLongFlag } from "#extensions/help/utils/readLongFlag.ts";
import type { HelpContract } from "#extensions/help/types";

/**
 * How many commands the help of `contract` leaves out as unavailable, none giving
 * no text, and the call listing them where the run has `--verbose`.
 *
 * @pure
 */
export function describeUnavailableCount({
  program,
  runOptions,
  unavailable,
  listings,
}: HelpContract): string | undefined {
  if (unavailable === 0) {
    return;
  }

  const count = unavailable === 1
    ? "1 command is unavailable"
    : `${unavailable} commands are unavailable`;

  const target = flatMap(listings.slice(0, 1), ({ paths: [path = []] }) => {
    return path;
  });

  return some(runOptions, (option) => readLongFlag(option) === "--verbose")
    ? `${count}, listed with the reason by: ${join([program, ...target, "--help", "--verbose"], " ")}`
    : count;
}
