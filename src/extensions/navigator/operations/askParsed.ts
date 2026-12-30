import { partition } from "@auaust/toolkit/array";

import { askDeclared } from "#extensions/navigator/operations/askDeclared.ts";
import { askOptional } from "#extensions/navigator/operations/askOptional.ts";
import { loadForm } from "#extensions/navigator/operations/loadForm.ts";
import { buildArguments } from "#extensions/navigator/utils/buildArguments.ts";
import { isAsked } from "#extensions/navigator/utils/isAsked.ts";
import { isRequired } from "#extensions/navigator/utils/isRequired.ts";
import { listOptional } from "#extensions/navigator/utils/listOptional.ts";
import type { LoadedDeclarations } from "#declarations";
import type {
  Form,
  GivenValues,
  Navigation,
  Place,
} from "#extensions/navigator/types";

type Confirm<Settled> = (
  args: readonly string[],
) => Promise<Settled | undefined>;

/**
 * Offers the optional values, then has `confirm` settle the arguments, until it
 * does or the person steps back from them.
 */
async function settleValues<Settled>(
  form: Form,
  values: GivenValues,
  confirm: Confirm<Settled>,
): Promise<{ readonly given: GivenValues; readonly settled?: Settled }> {
  const { declared } = form;

  let given = values;

  for (;;) {
    const chosen = await askOptional(form, given);

    ({ given } = chosen);

    if (!chosen.continued) {
      return { given };
    }

    const settled = await confirm(buildArguments(declared, given));

    if (settled !== undefined) {
      return { given, settled };
    }

    if (listOptional(declared, given).length === 0) {
      return { given };
    }
  }
}

/**
 * Asks for each value the command at `place` requires, then offers the others.
 * `confirm` receives the arguments after its name and answers what settles them,
 * the person otherwise changing them; `undefined` steps back.
 */
export async function askParsed<Settled>(
  place: Place,
  declared: LoadedDeclarations,
  navigation: Navigation,
  confirm: Confirm<Settled>,
): Promise<Settled | undefined> {
  const form = await loadForm(place, declared, navigation);

  const [asked, implied] = partition(
    [...declared.arguments, ...declared.options].filter(isRequired),
    isAsked,
  );

  let given: GivenValues = new Map(
    implied.map((each) => {
      return [each, []];
    }),
  );

  let step = 0;

  while (step >= 0) {
    const next = asked[step];

    if (next === undefined) {
      const chosen = await settleValues(form, given, confirm);

      if (chosen.settled !== undefined) {
        return chosen.settled;
      }

      ({ given } = chosen);

      step -= 1;
    } else {
      const changed = await askDeclared(form, given, next);

      given = changed ?? given;
      step += changed === undefined ? -1 : 1;
    }
  }
}
