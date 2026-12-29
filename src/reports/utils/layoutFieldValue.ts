import { isString } from "@auaust/toolkit";
import { last } from "@auaust/toolkit/array";

import { fieldGap } from "#reports/constants";
import { muteText } from "#reports/utils/muteText.ts";
import {
  paintLines,
  type PaintedLine,
  type TextPainter,
} from "#reports/utils/paintLines.ts";
import { splitCodeSpans } from "#reports/utils/splitCodeSpans.ts";
import type { ReportField, ReportText } from "#entries";

function readItems({ value }: ReportField): readonly ReportText[] {
  return !isString(value) && "items" in value ? value.items : [value];
}

function paintMuted(reported: ReportText, painter: TextPainter): PaintedLine {
  const muted = muteText(reported);

  return { painted: painter.text(muted), width: painter.measure(muted) };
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

  const lastLine = last(lines);

  if (
    lastLine === undefined ||
    (width !== undefined &&
      lastLine.width + fieldGap.length + closing.width > width)
  ) {
    return [...lines, closing];
  }

  return [
    ...lines.slice(0, -1),
    lastLine.width === 0
      ? closing
      : {
          painted: `${lastLine.painted}${fieldGap}${closing.painted}`,
          width: lastLine.width + fieldGap.length + closing.width,
        },
  ];
}

/**
 * The lines of a field's value, its trailer closing the last one where
 * `width` leaves room.
 *
 * @pure
 */
export function layoutFieldValue(
  field: ReportField,
  width: number | undefined,
  painter: TextPainter,
): readonly PaintedLine[] {
  return closeLines(
    valueLines(field, width, painter),
    field.trailer,
    width,
    painter,
  );
}
