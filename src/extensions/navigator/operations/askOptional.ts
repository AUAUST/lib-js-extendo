import { join, map } from "@auaust/toolkit/array";

import { askDeclared } from "#extensions/navigator/operations/askDeclared.ts";
import { refuseArguments } from "#extensions/navigator/operations/refuseArguments.ts";
import { refuseChange } from "#extensions/navigator/operations/refuseChange.ts";
import { buildArguments } from "#extensions/navigator/utils/buildArguments.ts";
import { describeDeclared } from "#extensions/navigator/utils/describeDeclared.ts";
import { describeGiven } from "#extensions/navigator/utils/describeGiven.ts";
import { giveValue } from "#extensions/navigator/utils/giveValue.ts";
import { isAsked } from "#extensions/navigator/utils/isAsked.ts";
import { labelRow } from "#extensions/navigator/utils/labelRow.ts";
import { listOptional } from "#extensions/navigator/utils/listOptional.ts";
import { namePlace } from "#extensions/navigator/utils/namePlace.ts";
import type {
  Declared,
  Form,
  GivenValues,
  PromptRow,
} from "#extensions/navigator/types";

interface OptionalRow {
  /**
   * What the row sets, absent from the one continuing.
   */
  readonly declared?: Declared;
}

function listRows(
  { declared, descriptions, navigation: { prompts } }: Form,
  given: GivenValues,
): PromptRow<OptionalRow>[] {
  const columns = prompts.measureRow();

  return [
    {
      value: {},
      label: "Continue",
    },
    ...map(listOptional(declared, given), (each) => {
      return {
        value: { declared: each },
        label: labelRow(
          `${describeDeclared(each)}${describeGiven(given.get(each))}`,
          descriptions.get(each) ?? "",
          { columns },
        ),
      };
    }),
  ];
}

/**
 * What is given once `declared` changes: its value asked for, or a boolean
 * option given or left out.
 */
async function changeValue(
  form: Form,
  given: GivenValues,
  declared: Declared,
): Promise<GivenValues> {
  if (isAsked(declared)) {
    return (await askDeclared(form, given, declared)) ?? given;
  }

  const flipped = giveValue(
    form.declared,
    given,
    declared,
    given.has(declared) ? undefined : [],
  );

  const refusal = await refuseChange(form, given, flipped);

  if (refusal === undefined) {
    return flipped;
  }

  form.navigation.prompts.warn(refusal);

  return given;
}

/**
 * Offers what the command may do without until the person continues with
 * arguments it accepts, returning what is then given and whether they did
 * rather than stepped back.
 */
export async function askOptional(
  form: Form,
  values: GivenValues,
): Promise<{ readonly given: GivenValues; readonly continued: boolean }> {
  const {
    place,
    declared,
    navigation: { prompts, request },
  } = form;

  let given = values;

  for (;;) {
    const rows = listRows(form, given);
    const offers = rows.length > 1;

    const picked = offers
      ? await prompts.pick(
          `${namePlace(place)}: continue, or set an optional value. Esc goes back.`,
          rows,
        )
      : {};

    if (picked === undefined) {
      return { given, continued: false };
    }

    if (picked.declared !== undefined) {
      given = await changeValue(form, given, picked.declared);

      continue;
    }

    const refusals = await refuseArguments(
      request,
      place.path,
      buildArguments(declared, given),
    );

    if (refusals.length === 0) {
      return { given, continued: true };
    }

    prompts.warn(join(refusals, "\n"));

    if (!offers) {
      return { given, continued: false };
    }
  }
}
