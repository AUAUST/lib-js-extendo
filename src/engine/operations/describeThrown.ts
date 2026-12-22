import { inspect } from "node:util";

import { isError } from "@auaust/toolkit/error";
import { isString } from "@auaust/toolkit/string";

/**
 * The text reporting a caught or rejected `value`: an error's message, a string
 * as it is, any other value inspected.
 */
export function describeThrown(value: unknown): string {
  if (isError(value)) {
    return value.message;
  }

  return isString(value) ? value : inspect(value);
}
