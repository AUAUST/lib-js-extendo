import { join } from "@auaust/toolkit/array";
import { isError } from "@auaust/toolkit/error";

import { describeThrown } from "#core/utils/describeThrown.ts";
import type { FailureDescriber } from "#core/types";

/**
 * `error`, then a `Caused by:` line per cause, each once, each as `describe`
 * states, else its message; a value neither an error nor a string is inspected.
 */
export function describeError(
  error: unknown,
  describe?: FailureDescriber,
): string {
  function describeOne(failure: unknown): string {
    return describe?.(failure) ?? describeThrown(failure);
  }

  const lines = [describeOne(error)];
  const seen = new Set<unknown>([error]);

  for (
    let cause = isError(error) ? error.cause : undefined;
    cause !== undefined && !seen.has(cause);
    cause = isError(cause) ? cause.cause : undefined
  ) {
    seen.add(cause);
    lines.push(`Caused by: ${describeOne(cause)}`);
  }

  return join(lines, "\n");
}
