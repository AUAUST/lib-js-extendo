import { isString } from "@auaust/toolkit";

import { listSpans } from "#reports/utils/listSpans.ts";
import { readReportText } from "#reports/utils/readReportText.ts";
import type { ReportSpan, ReportText } from "#entries";

interface Fragment {
  readonly span: ReportSpan;
}

type Piece = Fragment | "space" | "break";

function splitParts(span: ReportSpan, width: number | undefined): string[] {
  if (isString(span)) {
    return span.split(/( |\n)/u);
  }

  return width === undefined || span.text.length <= width
    ? span.text.split(/(\n)/u)
    : span.text.split(/( |\n)/u);
}

function splitPieces(text: ReportText, width: number | undefined): Piece[] {
  return listSpans(text).flatMap((span) => {
    return splitParts(span, width).flatMap((part): Piece[] => {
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

function groupWords(pieces: readonly Piece[]): (ReportSpan[] | "break")[] {
  const words: (ReportSpan[] | "break")[] = [];

  const word: ReportSpan[] = [];

  for (const piece of [...pieces, "space" as const]) {
    if (piece === "space" || piece === "break") {
      if (word.length > 0) {
        words.push([...word]);
        word.length = 0;
      }

      if (piece === "break") {
        words.push("break");
      }
    } else {
      word.push(piece.span);
    }
  }

  return words;
}

/**
 * The lines `text` wraps into within `width` columns, keeping whole each word,
 * each styled span that fits and each line break; no width wraps only at breaks.
 *
 * @pure
 */
export function wrapReportText(
  text: ReportText,
  width?: number,
): ReportSpan[][] {
  const lines: ReportSpan[][] = [];

  const line: ReportSpan[] = [];

  let used = 0;

  function close() {
    lines.push([...line]);
    line.length = 0;
    used = 0;
  }

  for (const word of groupWords(splitPieces(text, width))) {
    if (word === "break") {
      close();
    } else {
      const size = readReportText(word).length;

      if (used > 0 && width !== undefined && used + 1 + size > width) {
        close();
      }

      line.push(...(used > 0 ? [" ", ...word] : word));
      used += (used > 0 ? 1 : 0) + size;
    }
  }

  close();

  return lines;
}
