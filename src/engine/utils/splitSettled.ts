import type { Gathered } from "#engine/types";

/**
 * Splits settled promise results into the values fulfilled and the reasons
 * rejected, each in order.
 *
 * @pure
 */
export function splitSettled<Value>(
  results: readonly PromiseSettledResult<Value>[],
): Gathered<Value> {
  const values: Value[] = [];
  const failures: unknown[] = [];

  for (const result of results) {
    if (result.status === "fulfilled") {
      values.push(result.value);
    } else {
      failures.push(result.reason);
    }
  }

  return { values, failures };
}
