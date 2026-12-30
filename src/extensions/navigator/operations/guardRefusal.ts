import type { Refuse } from "#extensions/navigator/types";

/**
 * Creates a `refuse` handing its failures to `fail`.
 */
export function guardRefusal<Value>(
  refuse: Refuse<Value>,
  fail: (error: unknown) => void,
): Refuse<Value> {
  return async (value) => {
    try {
      return await refuse(value);
    } catch (error) {
      fail(error);
    }
  };
}
