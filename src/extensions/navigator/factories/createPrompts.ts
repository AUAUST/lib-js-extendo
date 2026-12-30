import {
  autocomplete,
  autocompleteMultiselect,
  log,
  select,
  text as writeText,
} from "@clack/prompts";

import { isArray } from "@auaust/toolkit";
import { find, map } from "@auaust/toolkit/array";
import { max } from "@auaust/toolkit/math";

import { createAsker } from "#extensions/navigator/factories/createAsker.ts";
import { awaitNoticed } from "#extensions/navigator/operations/awaitNoticed.ts";
import type { Prompts } from "#extensions/navigator/apis";
import type {
  PromptRow,
  PromptStreams,
  Refuse,
  SearchRequest,
} from "#extensions/navigator/types";

/**
 * The columns the guide and the mark of a row take, one left free.
 */
const rowLead = 6;

/**
 * Creates prompts reading `input` and drawing on `output`, for a run
 * aborting with `signal`.
 */
export function createPrompts({
  input,
  output,
  signal,
}: PromptStreams): Prompts {
  const { ask } = createAsker({
    input,
    output,
    signal,
  });

  function guard<Value>(
    refuse: Refuse<Value>,
    fail: (error: unknown) => void,
  ): Refuse<Value> {
    return async (value) => {
      try {
        return await refuse(value);
      } catch (error) {
        fail(error);
      }
    };
  }

  /** @effectful */
  async function search<Value extends object>({
    readMessage,
    list,
    refuse,
  }: SearchRequest<Value>): Promise<Value | undefined> {
    let rows: readonly PromptRow<Value>[] = [];

    function findValue(picked: unknown): Value | undefined {
      return find(rows, ({ value }) => value === picked)?.value;
    }

    const picked = await ask<object>((settings, fail) => {
      const accept = refuse && guard(refuse, fail);

      return autocomplete<object>({
        ...settings,
        get message() {
          return readMessage();
        },
        options() {
          const redraw = () => {
            if (this.state !== "active") {
              return;
            }

            this.emit("userInput", "");
            this.emit("userInput", this.userInput);

            output.emit("resize");
          };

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

  /** @effectful */
  async function pick<Value extends object>(
    message: string,
    rows: readonly PromptRow<Value>[],
  ): Promise<Value | undefined> {
    const picked = await ask<object>((settings) => {
      return select<object>({
        ...settings,
        message,
        options: [...rows],
      });
    });

    return find(rows, ({ value }) => value === picked)?.value;
  }

  /** @effectful */
  function pickSeveral(
    message: string,
    choices: readonly string[],
    { given, required }: Parameters<Prompts["pickSeveral"]>[2],
  ) {
    return ask<string[]>((settings) => {
      return autocompleteMultiselect<string>({
        ...settings,
        message,
        options: map(choices, (value) => {
          return { value };
        }),
        initialValues: [...given],
        required,
      });
    });
  }

  /** @effectful */
  function write(
    message: string,
    { given, refuse }: Parameters<Prompts["write"]>[1],
  ) {
    return ask<string>(async (settings, fail) => {
      const accept = guard(refuse, fail);

      const written = await writeText({
        ...settings,
        message,
        initialValue: given,
        validate: (value = "") => accept(value),
      });

      return written ?? "";
    });
  }

  return {
    measureRow() {
      return max((output.columns || 80) - rowLead, 1);
    },
    search,
    pick,
    pickSeveral,
    write,
    wait(message, task) {
      return awaitNoticed(message, task, output);
    },
    show(text) {
      output.write(`\n${text}\n`);
    },
    warn(text) {
      log.warn(text, { output });
    },
  };
}
