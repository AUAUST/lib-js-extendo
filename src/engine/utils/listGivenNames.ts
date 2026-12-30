import type { RunResolution } from "#engine/types";

/**
 * The names of the extensions' options given to the run `resolution` resolves,
 * none before it does.
 *
 * @pure
 */
export function listGivenNames(
  resolution: RunResolution | undefined,
): ReadonlySet<string> {
  return new Set([...(resolution?.given.keys() ?? [])].map(({ name }) => name));
}
