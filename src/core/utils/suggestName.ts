import { floor } from "@auaust/toolkit/math";

/**
 * The line a usage error about the unknown `name` ends with, suggesting
 * the closest of `candidates` within a third of its length in edits;
 * empty when none is.
 */
export async function suggestName(
  name: string,
  candidates: readonly string[],
): Promise<string> {
  const { closestMatch } = await import("leven");

  const match = closestMatch(name, candidates, {
    maxDistance: floor(name.length / 3),
  });

  return match === undefined ? "" : `\n(Did you mean ${match}?)`;
}
