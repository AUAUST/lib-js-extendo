import { filter, includes, join } from "@auaust/toolkit/array";
import { awaitAll } from "@auaust/toolkit/async";

import { refuseArguments } from "#extensions/navigator/operations/refuseArguments.ts";
import { buildArguments } from "#extensions/navigator/utils/buildArguments.ts";
import type { Form, GivenValues } from "#extensions/navigator/types";

/**
 * The usage errors `after` meets that `before` does not, those of the command's
 * own `parse` aside: what is given next may settle them.
 */
export async function refuseChange(
  { place, declared, navigation: { request } }: Form,
  before: GivenValues,
  after: GivenValues,
): Promise<string | undefined> {
  function refuse(given: GivenValues) {
    return refuseArguments(
      request,
      place.path,
      buildArguments(declared, given),
      { partial: true },
    );
  }

  const [met, found] = await awaitAll([refuse(before), refuse(after)]);

  const added = filter(found, (message) => !includes(met, message));

  return added.length === 0 ? undefined : join(added, "\n");
}
