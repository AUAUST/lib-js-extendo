import { filter } from "@auaust/toolkit/array";

import type {
  OptionDeclaration,
  ParsingCommandDeclaration,
} from "#declarations";
import type { ComposedProgram } from "#engine/types";

type DescribeDeclarer = (option: OptionDeclaration) => string;

function listFlags({ name, short }: OptionDeclaration): readonly string[] {
  return short === undefined ? [`--${name}`] : [`--${name}`, `-${short}`];
}

/**
 * @throws {TypeError} When two of `options`, whose values one record
 * holds, share a key.
 */
function checkKeys(
  options: readonly OptionDeclaration[],
  describeDeclarer: DescribeDeclarer,
): void {
  const declared = new Map<string, OptionDeclaration>();

  for (const option of options) {
    const earlier = declared.get(option.key);

    if (earlier !== undefined) {
      const first = describeDeclarer(earlier);
      const second = describeDeclarer(option);

      const declarers = first === second
        ? `${first} declares`
        : `${first} and the ${second} declare`;

      throw new TypeError(
        `The ${declarers} the --${earlier.name} and --${option.name} options, whose values share the ${option.key} key`,
      );
    }

    declared.set(option.key, option);
  }
}

/**
 * Indexes `options`, those the command `declaration` accepts, by name.
 *
 * @throws {TypeError} When two share a name or a short flag, or when two of the
 * command's own or two of extensions share a key, naming the extensions among
 * `owners` declaring them.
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

  checkKeys(
    filter(options, (option) => !owners.has(option)),
    describeDeclarer,
  );

  checkKeys(
    options.filter((option) => owners.has(option)),
    describeDeclarer,
  );

  return known;
}
