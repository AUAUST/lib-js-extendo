import { log, select } from "@clack/prompts";

import { find } from "@auaust/toolkit/array";
import { max } from "@auaust/toolkit/math";

import { createAsker } from "#extensions/navigator/factories/createAsker.ts";
import { awaitNoticed } from "#extensions/navigator/operations/awaitNoticed.ts";
import { pickTicked } from "#extensions/navigator/operations/pickTicked.ts";
import { searchRows } from "#extensions/navigator/operations/searchRows.ts";
import { writeText } from "#extensions/navigator/operations/writeText.ts";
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

  return {
    measureRow,
    search(request) {
      return searchRows(request, { ask, output });
    },
    pick,
    pickSeveral(request) {
      return pickTicked(request, { ask, output });
    },
    write(request) {
      return writeText(request, { ask, output });
    },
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
