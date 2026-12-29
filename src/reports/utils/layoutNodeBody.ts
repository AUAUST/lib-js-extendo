import { assemble, filter, flatMap, map } from "@auaust/toolkit/array";
import { max } from "@auaust/toolkit/math";
import { repeat } from "@auaust/toolkit/string";

import { fieldGap } from "#reports/constants";
import { layoutFieldValue } from "#reports/utils/layoutFieldValue.ts";
import { muteText } from "#reports/utils/muteText.ts";
import { paintLines, type TextPainter } from "#reports/utils/paintLines.ts";
import { splitCodeSpans } from "#reports/utils/splitCodeSpans.ts";
import type { ReportField, ReportText, TreeNode } from "#entries";

function paragraph(
  reported: ReportText,
  width: number | undefined,
  painter: TextPainter,
): string[] {
  return map(
    paintLines(splitCodeSpans(reported), width, "", painter),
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
  const shown = filter(fields, ({ audience }) => audience !== "machine");

  const ordered = [
    ...filter(shown, ({ role }) => role === "content"),
    ...filter(shown, ({ role }) => role === "reference"),
  ];

  const nameWidth = max(
    0,
    ...map(ordered, ({ name }) => {
      return painter.measure(name);
    }),
  );

  const valueColumn = nameWidth + fieldGap.length;

  const valueWidth = width === undefined ? undefined : width - valueColumn;

  return flatMap(ordered, (field) => {
    const lines = layoutFieldValue(field, valueWidth, painter);

    const name = painter.text(muteText(field.name));

    const padding = repeat(" ", valueColumn - painter.measure(field.name));

    return map(lines, ({ painted, width: used }, index) => {
      if (used === 0) {
        return index === 0 ? name : "";
      }

      return index === 0
        ? `${name}${padding}${painted}`
        : `${repeat(" ", valueColumn)}${painted}`;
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
