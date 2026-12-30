import { filter, includes, join } from "@auaust/toolkit/array";
import { awaitAll } from "@auaust/toolkit/async";

import { refuseArguments } from "#extensions/navigator/operations/refuseArguments.ts";
import { buildArguments } from "#extensions/navigator/utils/buildArguments.ts";
import type { Form, GivenValues } from "#extensions/navigator/types";

/**
 * The usage errors `after` meets that `before` does not.
 */
export async function refuseChange(
  { place, declared, navigation: { request } }: Form,
  before: GivenValues,
  after: GivenValues,
): Promise<string | undefined> {
  const [met, found] = await awaitAll([
    refuseArguments(request, place.path, buildArguments(declared, before)),
    refuseArguments(request, place.path, buildArguments(declared, after)),
  ]);

  const added = filter(found, (message) => !includes(met, message));

  return added.length === 0 ? undefined : join(added, "\n");
}
