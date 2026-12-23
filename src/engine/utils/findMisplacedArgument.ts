import type {
  ArgumentDeclaration,
  ParsingCommandDeclaration,
} from "#declarations";

/**
 * The error of the first of `declared`, the arguments of the command `name`,
 * that the one before it leaves no value or makes impossible to omit.
 *
 * @pure
 */
export function findMisplacedArgument(
  { name }: Pick<ParsingCommandDeclaration, "name">,
  declared: readonly ArgumentDeclaration[],
): TypeError | undefined {
  for (const [index, argument] of declared.slice(1).entries()) {
    const earlier = declared[index];

    if (earlier?.variadic) {
      return new TypeError(
        `The ${name} command declares the '${argument.name}' argument after the variadic '${earlier.name}', which takes every value left`,
      );
    }

    if (earlier?.optional && !argument.optional) {
      return new TypeError(
        `The ${name} command declares the required '${argument.name}' argument after the optional '${earlier.name}', which could never be omitted`,
      );
    }
  }
}
