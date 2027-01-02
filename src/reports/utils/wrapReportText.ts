import { isNumber, isString } from "@auaust/toolkit";
import { raw, repeat, split } from "@auaust/toolkit/string";

import { listSpans, type ReportSpan, type ReportText } from "#entries";
import type { EntryPainter } from "#reports/types";

interface Fragment {
  readonly span: ReportSpan;
}

type Measure = EntryPainter["measure"];

/**
 * `seam` is where a line may break with no space between its two sides.
 */
type Piece = Fragment | "space" | "seam" | "break";

interface Word {
  readonly spans: readonly ReportSpan[];
  /**
   * The spaces between it and the word before it.
   */
  readonly gap: 0 | 1;
}

const wide = raw`[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3001-\u303E\uFF01-\uFF60]`;

/**
 * Between two characters of a script written without spaces, but before closing
 * or after opening punctuation, and before a mark repeating or lengthening one.
 */
const seam = raw`(?<=[${wide}--[\p{Ps}\p{Pi}]])(?=[${wide}--[\p{Pe}\p{Pf}\p{Po}\p{Lm}\p{M}]])`;

const ascii = /^[\0-\x7F]*$/u;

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

function splitSeams(part: string, width: number | undefined): string[] {
  return width === undefined || ascii.test(part)
    ? [part]
    : split(part, new RegExp(seam, "v"));
}

function splitPieces(
  text: ReportText,
  measure: Measure,
  width: number | undefined,
): Piece[] {
  return listSpans(text).flatMap((span) => {
    const fits = (
      !isString(span) && (width === undefined || measure([span]) <= width)
    );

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

      return (fits ? [part] : splitSeams(part, width)).flatMap(
        (piece, index): Piece[] => {
          const fragment = {
            span: isString(span) ? piece : { text: piece, style: span.style },
          };

          return index === 0 ? [fragment] : ["seam", fragment];
        },
      );
    });
  });
}

function groupWords(pieces: readonly Piece[]): (Word | "break" | number)[] {
  const words: (Word | "break" | number)[] = [];

  const spans: ReportSpan[] = [];

  /**
   * The number of spaces the line starts with so far, `undefined` past them.
   */
  let leading: number | undefined = 0;

  let gap: Word["gap"] = 1;

  function close(next: Word["gap"]) {
    if (spans.length > 0) {
      words.push({ spans: [...spans], gap });
      spans.length = 0;
    }

    gap = next;
  }

  for (const piece of pieces) {
    if (piece === "space" && leading !== undefined) {
      leading += 1;
    } else if (piece === "space" || piece === "seam") {
      close(piece === "space" ? 1 : 0);
    } else if (piece === "break") {
      close(1);
      words.push("break");
      leading = 0;
    } else {
      if (leading !== undefined) {
        words.push(leading);
      }

      leading = undefined;
      spans.push(piece.span);
    }
  }

  close(1);

  return words;
}

/**
 * The lines `text` wraps into within `width` columns, words and styled
 * spans that fit kept, each repeating its line's leading spaces; no width
 * wraps only at breaks.
 *
 * @pure
 */
export function wrapReportText(
  text: ReportText,
  measure: Measure,
  width?: number,
): ReportSpan[][] {
  const limit = width ?? Number.POSITIVE_INFINITY;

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
      const { spans } = word;
      const size = measure(spans);

      if (used > 0 && used + word.gap + size > limit) {
        close();
      }

      const gap = used > 0 ? word.gap : indent;

      line.push(...(gap > 0 ? [repeat(" ", gap), ...spans] : spans));
      used += gap + size;
    }
  }

  close();

  return lines;
}
