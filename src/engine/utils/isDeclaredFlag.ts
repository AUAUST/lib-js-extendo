import type { OptionDeclaration } from "#declarations";
import type { ParseToken } from "#engine/types";

/**
 * Whether `token` gives `option` in a form it accepts: a boolean one takes
 * no inline value.
 *
 * @pure
 */
export function isDeclaredFlag(
  option: OptionDeclaration | undefined,
  token: Extract<ParseToken, { kind: "option" }>,
): boolean {
  return (
    option !== undefined &&
    !(option.type === "boolean" && token.inlineValue === true)
  );
}
