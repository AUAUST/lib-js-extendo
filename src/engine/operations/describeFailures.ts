import { join } from "@auaust/toolkit/array";
import { isError } from "@auaust/toolkit/error";

import { describeError } from "#engine/operations/describeError.ts";

/**
 * Describes `failures` once per distinct cause: each message of those sharing
 * one, then that cause's `Caused by:` lines.
 */
export function describeFailures(failures: readonly unknown[]): string[] {
  const groups = new Map<string, Set<string>>();

  for (const failure of failures) {
    if (!isError(failure) || failure.cause === undefined) {
      groups.set(describeError(failure), new Set());

      continue;
    }

    const cause = `Caused by: ${describeError(failure.cause)}`;

    groups.set(cause, new Set(groups.get(cause)).add(failure.message));
  }

  return [...groups].map(([description, messages]) => {
    return join([...messages, description], "\n");
  });
}
