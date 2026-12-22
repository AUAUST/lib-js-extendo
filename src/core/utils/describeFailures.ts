import { assemble, join } from "@auaust/toolkit/array";
import { isError } from "@auaust/toolkit/error";

import { describeError } from "#core/utils/describeError.ts";

/**
 * Describes `failures` once per distinct cause: the messages of those sharing
 * one, then that cause's `Caused by:` lines.
 *
 * @confined
 */
export function describeFailures(failures: readonly unknown[]): string[] {
  const groups = new Map<string, string[]>();

  for (const failure of failures) {
    if (!isError(failure) || failure.cause === undefined) {
      groups.set(describeError(failure), []);

      continue;
    }

    const cause = `Caused by: ${describeError(failure.cause)}`;

    groups.set(cause, assemble(groups.get(cause), [failure.message]));
  }

  return [...groups].map(([description, messages]) => {
    return join([...messages, description], "\n");
  });
}
