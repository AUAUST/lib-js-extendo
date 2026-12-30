import { isString } from "@auaust/toolkit";
import { awaitAll } from "@auaust/toolkit/async";

import type { LoadedDeclarations } from "#declarations";
import type { Form, Navigation, Place } from "#extensions/navigator/types";

/**
 * Loads what the command at `place` takes, a description failing to load left
 * out: its contract states the failure.
 */
export async function loadForm(
  place: Place,
  declared: LoadedDeclarations,
  navigation: Navigation,
): Promise<Form> {
  const { inspector } = navigation;

  const descriptions = await awaitAll(
    [...declared.arguments, ...declared.options].map(async (each) => {
      const loaded = await inspector
        .load(each.description, place.path)
        .catch(() => "");

      return [each, isString(loaded) ? loaded : ""] as const;
    }),
  );

  return {
    place,
    declared,
    descriptions: new Map(descriptions),
    navigation,
  };
}
