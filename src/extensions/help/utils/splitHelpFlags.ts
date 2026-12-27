import { split } from "@auaust/toolkit/string";

/**
 * Splits an option's `flags`, as help writes them, from the placeholder
 * of its value.
 *
 * @pure
 */
export function splitHelpFlags(flags: string): {
  readonly flag: string;
  readonly placeholder?: string;
} {
  const [flag = flags, placeholder] = split(flags, / (?=[<[])/u);

  return placeholder === undefined ? { flag } : { flag, placeholder };
}
