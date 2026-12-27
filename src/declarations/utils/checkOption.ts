import { isString } from "@auaust/toolkit";
import { includes } from "@auaust/toolkit/array";

const flagName = /^[^\s=-][^\s=]*$/u;

function isFlagName(value: unknown): boolean {
  return isString(value) && flagName.test(value);
}

/**
 * Checks that an option so declared can be given.
 *
 * @throws {TypeError} When its name or short flag is unusable, its type unknown,
 * or it conflicts with itself.
 * @pure
 */
export function checkOption({
  name,
  type,
  short,
  conflicts = [],
}: {
  readonly name: string;
  readonly type: unknown;
  readonly short?: string | undefined;
  readonly conflicts?: readonly string[] | undefined;
}): void {
  if (!isFlagName(name)) {
    throw new TypeError(
      `An option is named ${JSON.stringify(name)}: name it by its long flag, without leading dashes, spaces or "="`,
    );
  }

  if (type !== "boolean" && type !== "string") {
    throw new TypeError(
      `The --${name} option has the type ${JSON.stringify(type)}: it takes "boolean" or "string"`,
    );
  }

  if (short !== undefined && (!isFlagName(short) || short.length !== 1)) {
    throw new TypeError(
      `The --${name} option has the short flag ${JSON.stringify(short)}: it takes one character, without its dash`,
    );
  }

  if (includes(conflicts, name)) {
    throw new TypeError(`The --${name} option conflicts with itself`);
  }
}
