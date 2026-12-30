import { join } from "@auaust/toolkit/array";
import { raw, split } from "@auaust/toolkit/string";

const plain = /^[\w%+,\-./:@][\w%+,\-./:=@]*$/u;

/**
 * `argument` as a POSIX shell reads it back, quoted only when it must be.
 *
 * @pure
 */
export function quoteArgument(argument: string): string {
  return plain.test(argument)
    ? argument
    : `'${join(split(argument, "'"), raw`'\''`)}'`;
}
