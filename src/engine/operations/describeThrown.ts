import { isArray, isError, isString } from "@auaust/toolkit";
import { join, map } from "@auaust/toolkit/array";
import { get } from "@auaust/toolkit/object";

function describeUnnamed(error: Error): string {
  const errors = get(error, "errors");

  return isArray(errors) && errors.length > 0
    ? join(map(errors, describeThrown), "; ")
    : error.name;
}

/**
 * The text reporting a caught or rejected `value`: an error's message, or, when
 * empty, those of the errors it gathers, else its name; a string as it is, any
 * other value inspected.
 */
export function describeThrown(value: unknown): string {
  if (isError(value)) {
    return value.message === "" ? describeUnnamed(value) : value.message;
  }

  return isString(value)
    ? value
    : process.getBuiltinModule("node:util").inspect(value);
}
