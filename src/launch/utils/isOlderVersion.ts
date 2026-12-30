import { split } from "@auaust/toolkit/string";

const numeric = /^\d+$/u;

/**
 * Orders two dot-separated identifiers as semver does: numbers by value and
 * before texts, a missing one first.
 *
 * @pure
 */
function compareIdentifiers(
  one: string | undefined,
  other: string | undefined,
): number {
  if (one === other) {
    return 0;
  }

  if (one === undefined || other === undefined) {
    return one === undefined ? -1 : 1;
  }

  const isNumber = numeric.test(one);

  if (isNumber !== numeric.test(other)) {
    return isNumber ? -1 : 1;
  }

  if (isNumber) {
    return Number(one) - Number(other);
  }

  return one < other ? -1 : 1;
}

/**
 * Orders two texts by their first differing dot-separated identifier.
 *
 * @pure
 */
function compareLists(one: string, other: string): number {
  const identifiers = split(one, ".");
  const others = split(other, ".");
  const length = Math.max(identifiers.length, others.length);

  for (let index = 0; index < length; index += 1) {
    const order = compareIdentifiers(identifiers[index], others[index]);

    if (order !== 0) {
      return order;
    }
  }

  return 0;
}

/**
 * The release `version` states and its prerelease, without build metadata.
 *
 * @pure
 */
function splitVersion(version: string): readonly [string, string | undefined] {
  const [stated = ""] = split(version, "+");
  const dash = stated.indexOf("-");

  return dash === -1
    ? [stated, undefined]
    : [stated.slice(0, dash), stated.slice(dash + 1)];
}

/**
 * Whether the package version `version` precedes `other`, a prerelease
 * preceding its release.
 *
 * @pure
 */
export function isOlderVersion(version: string, other: string): boolean {
  const [release, prerelease] = splitVersion(version);
  const [otherRelease, otherPrerelease] = splitVersion(other);

  const order = compareLists(release, otherRelease);

  if (order !== 0 || prerelease === undefined) {
    return order < 0;
  }

  return (
    otherPrerelease === undefined ||
    compareLists(prerelease, otherPrerelease) < 0
  );
}
