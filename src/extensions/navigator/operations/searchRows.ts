import { autocomplete, type Option } from "@clack/prompts";
import type { AutocompletePrompt } from "@clack/core";

import { isArray } from "@auaust/toolkit";
import { find } from "@auaust/toolkit/array";

import { composeMessage } from "#extensions/navigator/operations/composeMessage.ts";
import { guardRefusal } from "#extensions/navigator/operations/guardRefusal.ts";
import { limitRows } from "#extensions/navigator/operations/limitRows.ts";
import type { Asker } from "#extensions/navigator/apis";
import type {
  PromptRow,
  PromptStreams,
  SearchRequest,
} from "#extensions/navigator/types";

/**
 * Asks for a row of a list typing narrows, highlighting the first one until the
 * person moves to another.
 */
export async function searchRows<Value extends object>(
  { readMessage, readLine, list, refuse }: SearchRequest<Value>,
  { ask, output }: Pick<PromptStreams, "output"> & Asker,
): Promise<Value | undefined> {
  let rows: readonly PromptRow<Value>[] = [];
  let listed = "";
  let moved = false;

  function findValue(picked: unknown): Value | undefined {
    return find(rows, ({ value }) => value === picked)?.value;
  }

  const picked = await ask<object>((settings, fail) => {
    const accept = refuse && guardRefusal(refuse, fail);

    let prompt: AutocompletePrompt<Option<object>> | undefined;

    function follow(drawn: NonNullable<typeof prompt>) {
      prompt = drawn;
    }

    function drawMessage(): string {
      const { state = "initial", focusedValue } = prompt ?? {};

      const highlighted = state === "cancel"
        ? undefined
        : findValue(focusedValue);

      return composeMessage(
        readMessage(),
        readLine(highlighted),
        state,
        output,
      );
    }

    return autocomplete<object>({
      ...settings,
      get message() {
        return drawMessage();
      },
      get maxItems() {
        return limitRows(drawMessage(), output);
      },
      options() {
        follow(this);

        // @debt drives the prompt library's own fields and events to redraw the list and place its highlight, which an upgrade could change
        const redraw = () => {
          if (this.state !== "active" && this.state !== "error") {
            return;
          }

          if (!moved && !this.isNavigating) {
            this.focusedValue = undefined;
          }

          this.emit("userInput", "");
          this.emit("userInput", this.userInput);

          output.emit("resize");
        };

        if (this.userInput === listed) {
          moved ||= this.isNavigating;
        } else {
          listed = this.userInput;
          moved = false;

          this.isNavigating = false;
          this.focusedValue = undefined;
        }

        rows = list(this.userInput, redraw);

        return [...rows];
      },
      filter: () => true,
      validate(value) {
        const row = isArray(value) ? undefined : findValue(value);

        return row === undefined ? "Pick a row of the list" : accept?.(row);
      },
    });
  });

  return findValue(picked);
}
