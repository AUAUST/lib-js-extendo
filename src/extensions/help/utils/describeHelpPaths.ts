import { join, keys } from "@auaust/toolkit/array";
import { addIfAbsent } from "@auaust/toolkit/setlike";

import type { CommandPath } from "#declarations";

function findVariedIndex(
  first: CommandPath,
  other: CommandPath,
): number | undefined {
  if (first.length !== other.length) {
    return;
  }

  const varied = [...keys(first)].filter((index) => {
    return first[index] !== other[index];
  });

  return varied.length === 1 ? varied[0] : undefined;
}

/**
 * Writes `first` with the names the `others` of its length differing from
 * it at one same index hold there, in brace notation, adding each one it
 * writes to `written`.
 *
 * @confined
 */
function describeVariants(
  first: CommandPath,
  others: readonly CommandPath[],
  written: Set<CommandPath>,
): string {
  const names: string[] = [];

  let varied: number | undefined;

  for (const other of others) {
    const index = findVariedIndex(first, other);

    if (
      written.has(other) ||
      index === undefined ||
      (varied !== undefined && index !== varied)
    ) {
      continue;
    }

    varied = index;

    names.push(other[index] ?? "");
    written.add(other);
  }

  const shown = [...first];

  if (varied !== undefined) {
    shown[varied] = `{${join([first[varied] ?? "", ...names], ",")}}`;
  }

  return join(shown, " ");
}

/**
 * Writes `paths` in brace notation, paths differing by one name sharing one part,
 * such as `{friction,missing} add`.
 *
 * @pure
 */
export function describeHelpPaths(paths: readonly CommandPath[]): string {
  const written = new Set<CommandPath>();

  const parts: string[] = [];

  for (const path of paths) {
    if (addIfAbsent(written, path)) {
      parts.push(describeVariants(path, paths, written));
    }
  }

  return join(parts, ", ");
}
