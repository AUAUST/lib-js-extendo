import { stripVTControlCharacters, styleText } from "node:util";

import { max } from "@auaust/toolkit/math";
import { trim } from "@auaust/toolkit/string";

import { fitColumns } from "#reports/utils/fitColumns.ts";
import { formatElapsed } from "#reports/utils/formatElapsed.ts";
import { readReportText } from "#reports/utils/readReportText.ts";
import type { ProgressEntry } from "#entries";
import type { StatusLine } from "#reports/apis";

const refreshInterval = 1000;

const unknownColumns = 80;

const margin = " ";

const gap = "  ";

const lineStart = "\r";

const eraseBelow = "\u001B[J";

function readLine({ text }: ProgressEntry): string {
  const plain = stripVTControlCharacters(readReportText(text));

  return trim(plain.replaceAll(/[\s\p{Cc}]+/gu, " "));
}

function describeCount({ settled, total }: ProgressEntry): string | undefined {
  if (total !== undefined) {
    return `${settled ?? 0}/${total}`;
  }

  return settled === undefined ? undefined : String(settled);
}

/**
 * Creates a status line on `stream`, a terminal, showing nothing yet. The cursor
 * stays at its start, so what a narrower terminal wrapped erases with it.
 *
 * @pure
 */
export function createStatusLine(stream: NodeJS.WriteStream): StatusLine {
  let current: ProgressEntry | undefined;
  let text: string | undefined;
  let since = 0;
  let refreshing: NodeJS.Timeout | undefined;

  /** @effectful */
  function draw(progress: ProgressEntry) {
    const columns = (stream.columns || unknownColumns) - margin.length - 1;

    const count = describeCount(progress);
    const elapsed = formatElapsed(performance.now() - since);

    const details = fitColumns(
      count === undefined ? elapsed : `${count}${gap}${elapsed}`,
      columns,
    );

    const { fitted } = fitColumns(
      readLine(progress),
      max(0, columns - details.width - gap.length),
    );

    const lead = fitted === "" ? "" : `${fitted}${gap}`;

    stream.write(
      `${lineStart}${margin}${lead}${styleText("dim", details.fitted, { stream })}${eraseBelow}${lineStart}`,
    );
  }

  /** @effectful */
  function refresh() {
    if (current !== undefined) {
      draw(current);
    }
  }

  /** @effectful */
  function hide() {
    if (current === undefined) {
      return;
    }

    current = undefined;

    clearInterval(refreshing);
    process.off("exit", hide);

    stream.write(`${lineStart}${eraseBelow}`);
  }

  /** @effectful */
  function show(progress: ProgressEntry) {
    const shown = readLine(progress);

    if (shown !== text) {
      text = shown;
      since = performance.now();
    }

    if (current === undefined) {
      refreshing = setInterval(refresh, refreshInterval).unref();
      process.once("exit", hide);
    }

    current = progress;

    draw(progress);
  }

  /** @effectful */
  function clear() {
    hide();

    text = undefined;
  }

  return {
    show,
    hide,
    clear,
  };
}
