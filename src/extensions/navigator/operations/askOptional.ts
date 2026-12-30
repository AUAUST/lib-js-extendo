import { filter, join, map } from "@auaust/toolkit/array";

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
import { matchesTyped } from "#extensions/navigator/utils/matchesTyped.ts";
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
  /**
   * What typing narrows it by.
   */
  readonly text: string;
}

function listRows(
  { declared, descriptions, navigation: { prompts } }: Form,
  given: GivenValues,
): PromptRow<OptionalRow>[] {
  const columns = prompts.measureRow();

  return [
    {
      value: { text: "Continue" },
      label: "Continue",
    },
    ...map(listOptional(declared, given), (each) => {
      const name = `${describeDeclared(each)}${describeGiven(given.get(each))}`;
      const description = descriptions.get(each) ?? "";

      return {
        value: { declared: each, text: `${name} ${description}` },
        label: labelRow(name, description, { columns }),
      };
    }),
  ];
}

/**
 * What is given with the boolean option `declared` given or left out.
 *
 * @pure
 */
function flipOption(
  form: Form,
  given: GivenValues,
  declared: Declared,
): GivenValues {
  return giveValue(
    form.declared,
    given,
    declared,
    given.has(declared) ? undefined : [],
  );
}

/**
 * What the command line shows as given once the row of `declared` is picked, an
 * option whose value is then asked for adding its flag.
 *
 * @pure
 */
function previewChange(
  form: Form,
  given: GivenValues,
  declared: Declared | undefined,
): GivenValues {
  if (declared === undefined) {
    return given;
  }

  if (!isAsked(declared)) {
    return flipOption(form, given, declared);
  }

  return declared.kind === "argument" || given.has(declared)
    ? given
    : new Map([...given, [declared, []]]);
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

  const flipped = flipOption(form, given, declared);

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
    navigation: { line, prompts, request },
  } = form;

  function listArguments(listed: GivenValues): readonly string[] {
    return [...place.path, ...buildArguments(declared, listed)];
  }

  let given = values;

  for (;;) {
    const current = given;
    const rows = listRows(form, current);
    const offers = rows.length > 1;

    const picked = offers
      ? await prompts.search<OptionalRow>({
          readMessage() {
            return `${namePlace(place)}: continue, or set an optional value. Esc goes back.`;
          },
          readLine(row) {
            return line.compare(
              listArguments(current),
              listArguments(previewChange(form, current, row?.declared)),
            );
          },
          list(typed) {
            return filter(rows, ({ value }) => matchesTyped(value.text, typed));
          },
        })
      : { text: "" };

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
