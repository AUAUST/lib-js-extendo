import { autocompleteMultiselect, type Option } from "@clack/prompts";
import type { AutocompletePrompt } from "@clack/core";

import { includes, map } from "@auaust/toolkit/array";

import { composeMessage } from "#extensions/navigator/operations/composeMessage.ts";
import { limitRows } from "#extensions/navigator/operations/limitRows.ts";
import type { Asker } from "#extensions/navigator/apis";
import type {
  ChoicesRequest,
  PromptStreams,
} from "#extensions/navigator/types";

/**
 * Asks for any number of choices, ticked in a list typing narrows.
 */
export async function pickTicked(
  { message, choices, given, required, readLine }: ChoicesRequest,
  { ask, output }: Pick<PromptStreams, "output"> & Asker,
): Promise<readonly string[] | undefined> {
  const options: Option<string>[] = map(choices, (value) => {
    return { value };
  });

  return ask<string[]>((settings) => {
    let prompt: AutocompletePrompt<Option<string>> | undefined;

    function follow(drawn: NonNullable<typeof prompt>) {
      prompt = drawn;
    }

    function readMessage(): string {
      const {
        state = "initial",
        selectedValues = given,
        focusedValue,
      } = prompt ?? {};

      const ticked: readonly string[] = selectedValues;

      const adds = (
        state !== "submit" &&
        state !== "cancel" &&
        focusedValue !== undefined &&
        !includes(ticked, focusedValue)
      );

      return composeMessage(
        message,
        readLine(ticked, adds ? [...ticked, focusedValue] : ticked),
        state,
        output,
      );
    }

    return autocompleteMultiselect<string>({
      ...settings,
      get message() {
        return readMessage();
      },
      get maxItems() {
        return limitRows(readMessage(), output);
      },
      options() {
        follow(this);

        return options;
      },
      initialValues: [...given],
      required,
    });
  });
}
