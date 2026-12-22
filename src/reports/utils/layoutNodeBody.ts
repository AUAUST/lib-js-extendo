import { isString } from "@auaust/toolkit";
import { assemble } from "@auaust/toolkit/array";
import { max } from "@auaust/toolkit/math";

import {
  styled,
  type ReportField,
  type ReportSpan,
  type ReportText,
  type TreeNode,
} from "#entries";
import { listSpans } from "#reports/utils/listSpans.ts";
import { splitCodeSpans } from "#reports/utils/splitCodeSpans.ts";
import { wrapReportText } from "#reports/utils/wrapReportText.ts";
import type { EntryPainter } from "#reports/types";

const fieldGap = "  ";

interface TextPainter extends Pick<EntryPainter, "text" | "mark"> {
  /**
   * The columns `text` takes once painted.
   */
  measure(text: ReportText): number;
}

interface PaintedLine {
  readonly painted: string;
  readonly width: number;
}

function readItems({ value }: ReportField): readonly ReportText[] {
  return !isString(value) && "items" in value ? value.items : [value];
}

function mute(reported: ReportText): ReportSpan[] {
  return listSpans(reported).map((span) => {
    return isString(span) ? styled("muted", span) : span;
  });
}

function paintMuted(reported: ReportText, painter: TextPainter): PaintedLine {
  const muted = mute(reported);

  return { painted: painter.text(muted), width: painter.measure(muted) };
}

function paintLines(
  spans: readonly ReportSpan[],
  width: number | undefined,
  lead: string,
  painter: TextPainter,
): PaintedLine[] {
  return wrapReportText(spans, width).map((line, index) => {
    return {
      painted: `${index === 0 ? painter.mark(lead) : " ".repeat(lead.length)}${painter.text(line)}`,
      width: lead.length + painter.measure(line),
    };
  });
}

function valueLines(
  field: ReportField,
  width: number | undefined,
  painter: TextPainter,
): PaintedLine[] {
  const items = readItems(field);

  if (field.role === "reference") {
    return items.map((value) => {
      return paintMuted(value, painter);
    });
  }

  const lead = items.length > 1 ? "- " : "";

  return items.flatMap((value) => {
    return paintLines(
      splitCodeSpans(value),
      width === undefined ? undefined : width - lead.length,
      lead,
      painter,
    );
  });
}

function closeLines(
  lines: readonly PaintedLine[],
  trailer: ReportText | undefined,
  width: number | undefined,
  painter: TextPainter,
): readonly PaintedLine[] {
  if (trailer === undefined) {
    return lines;
  }

  const closing = paintMuted(trailer, painter);

  const last = lines.at(-1);

  if (
    last === undefined ||
    (width !== undefined &&
      last.width + fieldGap.length + closing.width > width)
  ) {
    return [...lines, closing];
  }

  return [
    ...lines.slice(0, -1),
    last.width === 0
      ? closing
      : {
          painted: `${last.painted}${fieldGap}${closing.painted}`,
          width: last.width + fieldGap.length + closing.width,
        },
  ];
}

function paragraph(
  reported: ReportText,
  width: number | undefined,
  painter: TextPainter,
): string[] {
  return paintLines(splitCodeSpans(reported), width, "", painter).map(
    ({ painted }) => {
      return painted;
    },
  );
}

function fieldLines(
  fields: readonly ReportField[],
  width: number | undefined,
  painter: TextPainter,
): string[] {
  const shown = fields.filter(({ audience }) => audience !== "machine");

  const ordered = [
    ...shown.filter(({ role }) => role === "content"),
    ...shown.filter(({ role }) => role === "reference"),
  ];

  const nameWidth = max(
    0,
    ...ordered.map(({ name }) => {
      return painter.measure(name);
    }),
  );

  const valueColumn = nameWidth + fieldGap.length;

  const valueWidth = width === undefined ? undefined : width - valueColumn;

  return ordered.flatMap((field) => {
    const lines = closeLines(
      valueLines(field, valueWidth, painter),
      field.trailer,
      valueWidth,
      painter,
    );

    const name = painter.text(mute(field.name));

    const padding = " ".repeat(valueColumn - painter.measure(field.name));

    return lines.map(({ painted, width: used }, index) => {
      if (used === 0) {
        return index === 0 ? name : "";
      }

      return index === 0
        ? `${name}${padding}${painted}`
        : `${" ".repeat(valueColumn)}${painted}`;
    });
  });
}

/**
 * The lines of a node's fields and text, wrapped to `width` when given: names in
 * a column, references last, fields for machines left out.
 *
 * @pure
 */
export function layoutNodeBody(
  { fields = [], text }: TreeNode,
  width: number | undefined,
  painter: TextPainter,
): string[] {
  return assemble(
    fieldLines(fields, width, painter),
    text !== undefined && paragraph(text, width, painter),
  );
}
