import { describeArgumentUsage, describeOptionFlags } from "#engine";
import type { ArgumentDeclaration, OptionDeclaration } from "#declarations";

/**
 * Names an argument or option as usage text does.
 *
 * @pure
 */
export function describeDeclared(
  declared: ArgumentDeclaration | OptionDeclaration,
): string {
  return declared.kind === "argument"
    ? describeArgumentUsage(declared)
    : describeOptionFlags(declared);
}
