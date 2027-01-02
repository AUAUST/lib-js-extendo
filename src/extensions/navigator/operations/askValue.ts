import { isNonEmptyArray } from "@auaust/toolkit";
import { filter, flatMap, join, map, some } from "@auaust/toolkit/array";
import { split } from "@auaust/toolkit/string";

import { cutText } from "#extensions/navigator/utils/cutText.ts";
import { matchesTyped } from "#extensions/navigator/utils/matchesTyped.ts";
import type { ArgumentDeclaration, OptionDeclaration } from "#declarations";
import type { Prompts } from "#extensions/navigator/apis";
import type { Refuse } from "#extensions/navigator/types";

interface Asked {
  readonly message: string;
  /**
   * The texts given to it before.
   */
  readonly given: readonly string[];
  readonly required: boolean;
  /**
   * The text joining the items of one value.
   */
  readonly separator: string | undefined;
  /**
   * Whether it takes several values.
   */
  readonly repeats: boolean;
  readonly prompts: Prompts;
  readonly refuse: Refuse<readonly string[]>;
  /**
   * The command line once `next` is given in place of `built`, each by default
   * what was given before.
   */
  readLine(
    next: readonly string[] | undefined,
    built?: readonly string[],
  ): string;
}

async function askSeveralChoices(
  choices: readonly string[],
  asked: Asked,
): Promise<readonly string[] | undefined> {
  const { message, given, required, separator, repeats, prompts } = asked;

  function joinPicked(texts: readonly string[]): readonly string[] {
    return repeats || separator === undefined || texts.length === 0
      ? texts
      : [join(texts, separator)];
  }

  let picked = separator === undefined
    ? given
    : flatMap(given, (text) => split(text, separator));

  for (;;) {
    const answered = await prompts.pickSeveral({
      message,
      choices,
      given: picked,
      required,
      readLine(ticked, next) {
        return asked.readLine(joinPicked(next), joinPicked(ticked));
      },
    });

    if (answered === undefined || answered.length === 0) {
      return answered;
    }

    const texts = joinPicked(answered);

    const refusal = await asked.refuse(texts);

    if (refusal === undefined) {
      return texts;
    }

    prompts.warn(refusal);

    picked = answered;
  }
}

async function askChoice(
  choices: readonly string[],
  { message, required, prompts, refuse, readLine }: Asked,
): Promise<readonly string[] | undefined> {
  const columns = prompts.measureRow();

  const rows = map(choices, (choice) => {
    return {
      value: { texts: [choice] },
      label: cutText(choice, columns),
    };
  });

  const none = {
    value: { texts: [] },
    label: "(none)",
  };

  const picked = await prompts.search<{ texts: readonly string[] }>({
    readMessage: () => message,
    readLine: (highlighted) => readLine(highlighted?.texts),
    list(typed) {
      const matching = filter(rows, ({ value }) => {
        return some(value.texts, (text) => matchesTyped(text, typed));
      });

      return required || typed !== "" ? matching : [...matching, none];
    },
    async refuse({ texts }) {
      return texts.length === 0 ? undefined : refuse(texts);
    },
  });

  return picked?.texts;
}

async function askText({
  message,
  given: [given = ""],
  required,
  prompts,
  refuse,
  readLine,
}: Asked): Promise<readonly string[] | undefined> {
  const written = await prompts.write({
    message,
    given,
    readLine(typed) {
      return readLine(
        typed === undefined
          ? undefined
          : filter([typed], (text) => {
              return text !== "";
            }),
      );
    },
    async refuse(text) {
      if (text === "") {
        return required ? "A value is required" : undefined;
      }

      return refuse([text]);
    },
  });

  if (written !== undefined) {
    return written === "" ? [] : [written];
  }
}

async function askTexts(asked: Asked): Promise<readonly string[] | undefined> {
  const { message, required, refuse } = asked;
  const typed = [...asked.given];
  const texts: string[] = [];

  for (;;) {
    const position = texts.length;

    const written = await askText({
      ...asked,
      message: `${message}\nValue ${position + 1}, or nothing to end`,
      given: typed.slice(position, position + 1),
      required: required && position === 0,
      refuse: (added) => refuse([...texts, ...added]),
      readLine: (added = []) => asked.readLine([...texts, ...added], texts),
    });

    if (written === undefined) {
      if (texts.pop() === undefined) {
        return;
      }
    } else if (written.length === 0) {
      return texts;
    } else {
      texts.push(...written);
      typed.splice(position, 1, ...written);
    }
  }
}

/**
 * Asks for the texts to give `declared`, none to leave it out, `undefined` once
 * the person steps back.
 */
export async function askValue(
  declared: ArgumentDeclaration | OptionDeclaration,
  choices: readonly string[] | undefined,
  settings: Omit<Asked, "separator" | "repeats">,
): Promise<readonly string[] | undefined> {
  const asked: Asked = {
    ...settings,
    separator: declared.separator,
    repeats: declared.kind === "argument"
      ? declared.variadic
      : declared.multiple,
  };

  if (isNonEmptyArray(choices)) {
    return declared.list
      ? askSeveralChoices(choices, asked)
      : askChoice(choices, asked);
  }

  return asked.repeats ? askTexts(asked) : askText(asked);
}
