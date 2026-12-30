import { findIndex, join, map, toReversed } from "@auaust/toolkit/array";
import { min } from "@auaust/toolkit/math";

type Mark = (word: string) => string;

function countShared(
  built: readonly string[],
  next: readonly string[],
): number {
  const differing = findIndex(next, (word, index) => word !== built[index]);

  return differing === -1 ? next.length : differing;
}

/**
 * The words of `next`, those between what it starts and ends with as `built`
 * does marked as added, or, when it only lacks some, `built` with these marked.
 *
 * @pure
 */
export function markChanges(
  built: readonly string[],
  next: readonly string[],
  marks: { readonly kept: Mark; readonly added: Mark; readonly removed: Mark },
): string {
  const start = countShared(built, next);

  const end = min(
    countShared(toReversed(built), toReversed(next)),
    built.length - start,
    next.length - start,
  );

  const added = next.slice(start, next.length - end);
  const removed = built.slice(start, built.length - end);

  return join(
    [
      ...map(next.slice(0, start), marks.kept),
      ...(added.length > 0
        ? map(added, marks.added)
        : map(removed, marks.removed)),
      ...map(next.slice(next.length - end), marks.kept),
    ],
    " ",
  );
}
