import { styleText } from "node:util";

import { TextPrompt } from "@clack/core";
import { S_BAR, S_BAR_END, symbol } from "@clack/prompts";

import { join } from "@auaust/toolkit/array";
import { trim } from "@auaust/toolkit/string";

import { composeMessage } from "#extensions/navigator/operations/composeMessage.ts";
import { guardRefusal } from "#extensions/navigator/operations/guardRefusal.ts";
import type { Asker } from "#extensions/navigator/apis";
import type { PromptStreams, TextRequest } from "#extensions/navigator/types";

type Format = Parameters<typeof styleText>[0];

/**
 * The lines under the message of `prompt`, as the prompt library's own
 * `text` draws them.
 */
// @debt copies the look of the prompt library's `text`, which shows nothing typed before submission, so an upgrade can make the two differ
function drawInput({
  state,
  error,
  userInput,
  userInputWithCursor,
}: Omit<TextPrompt, "prompt">): readonly string[] {
  function mark(color: Format, bar: string, text = ""): string {
    return `${styleText(color, bar)}${text === "" ? "" : `  ${text}`}`;
  }

  const typing = userInput === ""
    ? styleText(["inverse", "hidden"], "_")
    : userInputWithCursor;

  switch (state) {
    case "validating": {
      return [
        mark("cyan", S_BAR, styleText("dim", typing)),
        mark("cyan", S_BAR_END, styleText("dim", "Validating...")),
        "",
      ];
    }

    case "error": {
      return [
        mark("yellow", S_BAR, typing),
        mark("yellow", S_BAR_END, styleText("yellow", error)),
        "",
      ];
    }

    case "submit": {
      return [mark("gray", S_BAR, userInput && styleText("dim", userInput))];
    }

    case "cancel": {
      return [
        mark(
          "gray",
          S_BAR,
          userInput && styleText(["strikethrough", "dim"], userInput),
        ),
        ...(trim(userInput) === "" ? [] : [mark("gray", S_BAR)]),
      ];
    }

    default: {
      return [mark("cyan", S_BAR, typing), mark("cyan", S_BAR_END), ""];
    }
  }
}

/**
 * Asks for a text, its message following what is typed.
 */
export async function writeText(
  { message, given, refuse, readLine }: TextRequest,
  { ask, output }: Pick<PromptStreams, "output"> & Asker,
): Promise<string | undefined> {
  return ask<string>(async (settings, fail) => {
    const accept = guardRefusal(refuse, fail);

    const written = await new TextPrompt({
      ...settings,
      initialValue: given,
      validate: (value = "") => accept(value),
      render() {
        const { state, userInput } = this;

        const line = readLine(state === "cancel" ? undefined : userInput);

        return join(
          [
            styleText("gray", S_BAR),
            `${symbol(state)}  ${composeMessage(message, line, state, output)}`,
            ...drawInput(this),
          ],
          "\n",
        );
      },
    }).prompt();

    return written ?? "";
  });
}
