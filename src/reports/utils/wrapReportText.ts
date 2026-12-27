import { isNumber, isString } from "@auaust/toolkit";
import { repeat, split } from "@auaust/toolkit/string";

import { listSpans, type ReportSpan, type ReportText } from "#entries";
import type { EntryPainter } from "#reports/types";

interface Fragment {
  readonly span: ReportSpan;
}

type Measure = EntryPainter["measure"];

type Piece = Fragment | "space" | "break";

/**
 * A word, a line break, or the number of spaces a line starts with.
 */
type Word = ReportSpan[] | "break" | number;

function splitParts(
  span: ReportSpan,
  measure: Measure,
  width: number | undefined,
): string[] {
  if (isString(span)) {
    return split(span, /( |\n)/u);
  }

  return width === undefined || measure([span]) <= width
    ? split(span.text, /(\n)/u)
    : split(span.text, /( |\n)/u);
}

function splitPieces(
  text: ReportText,
  measure: Measure,
  width: number | undefined,
): Piece[] {
  return listSpans(text).flatMap((span) => {
    return splitParts(span, measure, width).flatMap((part): Piece[] => {
      if (part === " ") {
        return ["space"];
      }

      if (part === "\n") {
        return ["break"];
      }

      if (part === "") {
        return [];
      }

      return [
        { span: isString(span) ? part : { text: part, style: span.style } },
      ];
    });
  });
}

function groupWords(pieces: readonly Piece[]): Word[] {
  const words: Word[] = [];

  const word: ReportSpan[] = [];

  let leading: number | undefined = 0;

  for (const piece of [...pieces, "space" as const]) {
    if (piece === "space" && leading !== undefined) {
      leading += 1;
    } else if (piece === "space" || piece === "break") {
      if (word.length > 0) {
        words.push([...word]);
        word.length = 0;
      }

      if (piece === "break") {
        words.push("break");
        leading = 0;
      }
    } else {
      if (leading !== undefined) {
        words.push(leading);
      }

      leading = undefined;
      word.push(piece.span);
    }
  }

  return words;
}

/**
 * The lines `text` wraps into within `width` columns, whole words and styled
 * spans that fit kept, each repeating the spaces its line starts with; no width
 * wraps only at breaks.
 *
 * @pure
 */
export function wrapReportText(
  text: ReportText,
  measure: Measure,
  width?: number,
): ReportSpan[][] {
  const lines: ReportSpan[][] = [];

  const line: ReportSpan[] = [];

  let used = 0;

  let indent = 0;

  function close() {
    lines.push([...line]);
    line.length = 0;
    used = 0;
  }

  for (const word of groupWords(splitPieces(text, measure, width))) {
    if (word === "break") {
      close();
      indent = 0;
    } else if (isNumber(word)) {
      indent = word;
    } else {
      const size = measure(word);

      if (used > 0 && width !== undefined && used + 1 + size > width) {
        close();
      }

      const gap = used > 0 ? 1 : indent;

      line.push(...(gap > 0 ? [repeat(" ", gap), ...word] : word));
      used += gap + size;
    }
  }

  close();

  return lines;
}
