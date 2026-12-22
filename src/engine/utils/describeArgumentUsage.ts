import type { ArgumentDeclaration } from "#declarations";

/**
 * Describes a positional argument as usage text, such as `<name>`, `[name]`
 * or `<name...>`.
 *
 * @pure
 */
export function describeArgumentUsage({
  name,
  optional,
  variadic,
}: ArgumentDeclaration): string {
  const shown = variadic ? `${name}...` : name;

  return optional ? `[${shown}]` : `<${shown}>`;
}
