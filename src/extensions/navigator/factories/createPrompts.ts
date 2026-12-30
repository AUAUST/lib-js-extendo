import {
  autocompleteMultiselect,
  log,
  select,
  text as writeText,
} from "@clack/prompts";

import { find, map } from "@auaust/toolkit/array";
import { max } from "@auaust/toolkit/math";

import { createAsker } from "#extensions/navigator/factories/createAsker.ts";
import { awaitNoticed } from "#extensions/navigator/operations/awaitNoticed.ts";
import { guardRefusal } from "#extensions/navigator/operations/guardRefusal.ts";
import { searchRows } from "#extensions/navigator/operations/searchRows.ts";
import { cutText } from "#extensions/navigator/utils/cutText.ts";
import type { Prompts } from "#extensions/navigator/apis";
import type { PromptRow, PromptStreams } from "#extensions/navigator/types";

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

  function measureRow() {
    return max((output.columns || 80) - rowLead, 1);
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
      const accept = guardRefusal(refuse, fail);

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
    measureRow,
    search(request) {
      return searchRows(request, { ask, output });
    },
    pick,
    pickSeveral,
    write,
    wait(message, task) {
      return awaitNoticed(cutText(message, measureRow()), task, output);
    },
    show(text) {
      output.write(`\n${text}\n`);
    },
    warn(text) {
      log.warn(text, { output });
    },
  };
}
