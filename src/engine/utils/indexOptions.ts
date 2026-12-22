import type {
  OptionDeclaration,
  ParsingCommandDeclaration,
} from "#declarations";
import type { ComposedProgram } from "#engine/types";

function listFlags({ name, short }: OptionDeclaration): readonly string[] {
  return short === undefined ? [`--${name}`] : [`--${name}`, `-${short}`];
}

/**
 * Indexes `options`, those the command `declaration` accepts, by name.
 *
 * @throws {TypeError} When two share a name or a short flag, naming the extensions
 * among `owners` declaring them.
 * @pure
 */
export function indexOptions(
  declaration: ParsingCommandDeclaration,
  options: readonly OptionDeclaration[],
  owners: ComposedProgram["options"],
): ReadonlyMap<string, OptionDeclaration> {
  const known = new Map<string, OptionDeclaration>();
  const declared = new Map<string, OptionDeclaration>();

  function describeDeclarer(option: OptionDeclaration): string {
    const owner = owners.get(option);

    return owner === undefined
      ? `${declaration.name} command`
      : `${owner.name} extension`;
  }

  for (const option of options) {
    for (const flag of listFlags(option)) {
      const earlier = declared.get(flag);

      if (earlier !== undefined) {
        throw new TypeError(
          owners.get(earlier) === owners.get(option)
            ? `The ${describeDeclarer(option)} declares the ${flag} option twice`
            : `The ${describeDeclarer(earlier)} and the ${describeDeclarer(option)} both declare the ${flag} option`,
        );
      }

      declared.set(flag, option);
    }

    known.set(option.name, option);
  }

  return known;
}
