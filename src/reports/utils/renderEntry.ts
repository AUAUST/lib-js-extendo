import { assemble, flatMap, map } from "@auaust/toolkit/array";

import {
  formatDuration,
  joinReportText,
  styled,
  type LineEntry,
  type ReportEntry,
  type ReportText,
} from "#entries";
import { indent } from "#reports/constants";
import { readLaterEntry } from "#reports/utils/readLaterEntry.ts";
import { renderNodes } from "#reports/utils/renderNodes.ts";
import { renderTable } from "#reports/utils/renderTable.ts";
import type { EntryPainter } from "#reports/types";

/**
 * What `entry` states: its subject, its text, then its detail.
 *
 * @pure
 */
function readStatement({ subject, text, detail }: LineEntry): ReportText {
  return joinReportText(
    assemble(
      subject !== undefined && [[styled("identifier", subject)]],
      [text],
      detail !== undefined && [[styled("muted", detail)]],
    ),
    " ",
  );
}

/**
 * The lines `entry` prints as `painter` paints them: nothing for an entry holding
 * no item, row or node, its text for one of a kind added later.
 *
 * @pure
 */
export function renderEntry(
  entry: ReportEntry,
  painter: EntryPainter,
): string[] {
  switch (entry.kind) {
    case "line": {
      const text = painter.text(readStatement(entry));

      const line = entry.source === undefined
        ? text
        : `${painter.text([{ text: entry.source, style: "path" }])}: ${text}`;

      return [
        entry.fix === undefined
          ? line
          : `${line}\n${indent}${painter.text(entry.fix)}`,
      ];
    }

    case "progress": {
      return [painter.text(entry.text)];
    }

    case "title": {
      return [painter.heading(entry.text)];
    }

    case "completion": {
      const text = painter.text(entry.text);

      return [
        entry.duration === undefined
          ? text
          : `${text} ${painter.mark(`(${formatDuration(entry.duration)})`)}`,
      ];
    }

    case "list": {
      return map(entry.items, (item) => {
        return `${painter.mark("-")} ${painter.text(item)}`;
      });
    }

    case "table": {
      return entry.rows.length === 0 ? [] : renderTable(entry, painter);
    }

    case "tree": {
      return renderNodes(
        entry.nodes,
        {
          compact: entry.compact,
          branched: false,
          prefix: "",
          under: "top",
        },
        painter,
      );
    }

    case "stack": {
      return [painter.mark(entry.trace)];
    }

    case "data": {
      const entries = painter.audience === "person"
        ? (entry.person ?? entry.entries)
        : entry.entries;

      return flatMap(entries, (content) => {
        return renderEntry(content, painter);
      });
    }

    default: {
      return [painter.text(readLaterEntry(entry satisfies never))];
    }
  }
}
