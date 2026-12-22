import type {
  OptionDeclaration,
  ParsingCommandDeclaration,
} from "#declarations";
import type { ComposedProgram } from "#engine/types";

/**
 * Indexes `options`, those the command `declaration` accepts, by name.
 *
 * @throws {TypeError} When two share a name, naming the extensions among
 * `owners` declaring them.
 * @pure
 */
export function indexOptions(
  declaration: ParsingCommandDeclaration,
  options: readonly OptionDeclaration[],
  owners: ComposedProgram["options"],
): ReadonlyMap<string, OptionDeclaration> {
  const known = new Map<string, OptionDeclaration>();

  for (const option of options) {
    const earlier = known.get(option.name);

    if (earlier !== undefined) {
      const owner = owners.get(option);
      const other = owners.get(earlier);

      if (owner !== undefined) {
        const declarer = other === undefined
          ? `${declaration.name} command`
          : `${other.name} extension`;

        throw new TypeError(
          `The ${declarer} and the ${owner.name} extension both declare the --${option.name} option`,
        );
      }

      throw new TypeError(
        `The ${declaration.name} command declares the --${option.name} option twice`,
      );
    }

    known.set(option.name, option);
  }

  return known;
}
