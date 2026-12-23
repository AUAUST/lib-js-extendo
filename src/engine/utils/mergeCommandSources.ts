import { join } from "@auaust/toolkit/array";

import { listNames } from "#engine/utils/listNames.ts";
import type { CommandPath } from "#declarations";
import type { Origin, ProvidedStep } from "#engine/types";

interface Owner {
  readonly origin: Origin;
  readonly label: string;
}

/**
 * @throws {TypeError} When `later` may not provide what `earlier` does.
 */
function checkRepeat(earlier: Owner, later: Owner, described: string): void {
  if (earlier.origin !== later.origin && later.origin.shadowable) {
    return;
  }

  throw new TypeError(
    earlier.origin === later.origin && earlier.label === later.label
      ? `${described} comes twice from ${later.label}`
      : `${described} comes from both ${earlier.label} and ${later.label}`,
  );
}

/**
 * Checks that no two origins of `steps`, provided in order by the group at
 * `path`, provide one name, unless the later one is shadowable.
 *
 * @returns The entries each name leads to, earlier origins winning.
 * @throws {TypeError} When two origins provide one name, the later not shadowable,
 * or one origin provides a name twice.
 * @pure
 */
export function mergeCommandSources(
  steps: readonly ProvidedStep[],
  path: CommandPath,
): readonly ProvidedStep[] {
  const owners = new Map<string, Owner>();
  const merged: ProvidedStep[] = [];
  const group = join(path, " ");

  for (const step of steps) {
    const { entry, origin } = step;

    const provider: Owner = {
      origin,
      label: entry.kind === "mount" ? entry.origin : origin.label,
    };

    const names = listNames(entry);

    for (const name of names) {
      const owner = owners.get(name);

      if (owner !== undefined) {
        checkRepeat(owner, provider, `The '${name}' command in '${group}'`);
      }
    }

    if (owners.has(entry.name)) {
      continue;
    }

    for (const name of names) {
      if (!owners.has(name)) {
        owners.set(name, provider);
      }
    }

    merged.push(step);
  }

  return merged;
}
