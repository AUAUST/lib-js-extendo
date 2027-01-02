import { find } from "@auaust/toolkit/array";
import { floor } from "@auaust/toolkit/math";

/**
 * Whether swapping two neighbouring characters of `name` gives `candidate`.
 *
 * @pure
 */
function isTransposed(name: string, candidate: string): boolean {
  if (name.length !== candidate.length) {
    return false;
  }

  for (let index = 0; index < name.length - 1; index += 1) {
    if (name[index] !== candidate[index]) {
      return (
        name[index] === candidate[index + 1] &&
        name[index + 1] === candidate[index] &&
        name.slice(index + 2) === candidate.slice(index + 2)
      );
    }
  }

  return false;
}

/**
 * The line suggesting, for the unknown `name`, a candidate two swapped
 * characters away or else the closest within a third of its length in edits;
 * empty without one.
 */
export async function suggestName(
  name: string,
  candidates: readonly string[],
): Promise<string> {
  const { closestMatch } = await import("leven");

  const match = (
    find(candidates, (candidate) => isTransposed(name, candidate)) ??
    closestMatch(name, candidates, {
      maxDistance: floor(name.length / 3),
    })
  );

  return match === undefined ? "" : `\n(Did you mean ${match}?)`;
}
