import { flatMap, join } from "@auaust/toolkit/array";

import { listNames } from "#engine/utils/listNames.ts";
import type { CommandPath } from "#declarations";
import type { Origin, ProvidedStep, RepeatedStep } from "#engine/types";

interface Owner {
  readonly origin: Origin;
  readonly label: string;
}

/**
 * The error of `later` providing what `earlier` does, `undefined` when it yields.
 *
 * @pure
 */
function describeRepeat(
  earlier: Owner,
  later: Owner,
  described: string,
): TypeError | undefined {
  if (earlier.origin !== later.origin && later.origin.shadowable) {
    return;
  }

  return new TypeError(
    earlier.origin === later.origin && earlier.label === later.label
      ? `${described} comes twice from ${later.label}`
      : `${described} comes from both ${earlier.label} and ${later.label}`,
  );
}

/**
 * Merges `steps`, provided in order by the group at `path`: `merged` drops those
 * an earlier origin shadows, `repeats` tells those kept despite repeating a name.
 *
 * @pure
 */
export function mergeCommandSources(
  steps: readonly ProvidedStep[],
  path: CommandPath,
): {
  readonly merged: readonly ProvidedStep[];
  readonly repeats: readonly RepeatedStep[];
} {
  const owners = new Map<string, Owner>();
  const merged: ProvidedStep[] = [];
  const repeats: RepeatedStep[] = [];
  const group = join(path, " ");

  for (const step of steps) {
    const { entry, origin } = step;

    const provider: Owner = {
      origin,
      label: entry.kind === "mount" ? entry.origin : origin.label,
    };

    const names = listNames(entry);

    const [error] = flatMap(names, (name) => {
      const owner = owners.get(name);

      return owner === undefined
        ? []
        : (describeRepeat(
            owner,
            provider,
            `The '${name}' command in '${group}'`,
          ) ?? []);
    });

    if (error !== undefined) {
      repeats.push({ entry, error });
    } else if (owners.has(entry.name)) {
      continue;
    }

    for (const name of names) {
      if (!owners.has(name)) {
        owners.set(name, provider);
      }
    }

    merged.push(step);
  }

  return { merged, repeats };
}
