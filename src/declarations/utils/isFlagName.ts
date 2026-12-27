import { isString } from "@auaust/toolkit";

const flagName = /^[^\s=-][^\s=]*$/u;

/**
 * Whether an option can have the name `value`: a long flag without its dashes.
 *
 * @pure
 */
export function isFlagName(value: unknown): boolean {
  return isString(value) && flagName.test(value);
}
