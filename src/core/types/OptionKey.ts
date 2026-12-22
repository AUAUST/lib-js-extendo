/**
 * The key an option named `Name` gives its value: its name with each dash dropped
 * and the character after it upper-cased, `duplicate-of` keying `duplicateOf`.
 */
export type OptionKey<
  Name extends string,
> = Name extends `${infer Head}-${infer Tail}`
  ? `${Head}${OptionKey<Capitalize<Tail>>}`
  : Name;
