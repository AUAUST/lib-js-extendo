import { askValue } from "#extensions/navigator/operations/askValue.ts";
import { refuseChange } from "#extensions/navigator/operations/refuseChange.ts";
import { buildArguments } from "#extensions/navigator/utils/buildArguments.ts";
import { describeDeclared } from "#extensions/navigator/utils/describeDeclared.ts";
import { giveValue } from "#extensions/navigator/utils/giveValue.ts";
import { isRequired } from "#extensions/navigator/utils/isRequired.ts";
import type { Declared, Form, GivenValues } from "#extensions/navigator/types";

/**
 * Asks for the value of `asked`, returning what is then given, `undefined` once
 * the person steps back.
 */
export async function askDeclared(
  form: Form,
  given: GivenValues,
  asked: Declared,
): Promise<GivenValues | undefined> {
  const { place, declared, descriptions, navigation } = form;
  const { inspector, line, prompts } = navigation;
  const without = giveValue(declared, given, asked, undefined);

  function listArguments(values: GivenValues): readonly string[] {
    return [...place.path, ...buildArguments(declared, values)];
  }

  const description = descriptions.get(asked) ?? "";

  const texts = await askValue(
    asked,
    await inspector.loadChoices(asked, place.path),
    {
      message: `${describeDeclared(asked)}${description === "" ? "" : `: ${description}`}`,
      given: given.get(asked) ?? [],
      required: isRequired(asked),
      prompts,
      readLine(next, built) {
        return line.compare(
          listArguments(
            built === undefined
              ? given
              : giveValue(declared, given, asked, built),
          ),
          listArguments(
            next === undefined
              ? given
              : giveValue(declared, given, asked, next),
          ),
        );
      },
      refuse(texts) {
        return refuseChange(
          form,
          without,
          giveValue(declared, without, asked, texts),
        );
      },
    },
  );

  return texts && giveValue(declared, given, asked, texts);
}
