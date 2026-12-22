import { isArray } from "@auaust/toolkit";

/**
 * Gives back `input`, a lazy input or a list of them, each promise it holds
 * failing where it is read, never the process as an unhandled rejection.
 *
 * @confined
 */
export function deferRejections<T>(input: T): T {
  if (input instanceof Promise) {
    input.catch(() => {});
  } else if (isArray(input)) {
    for (const item of input) {
      deferRejections(item);
    }
  }

  return input;
}
