import { map } from "@auaust/toolkit/array";

import { listChildNodes } from "#reports/utils/listChildNodes.ts";
import { readLaterEntry } from "#reports/utils/readLaterEntry.ts";
import { readReportText } from "#reports/utils/readReportText.ts";
import { selectStream } from "#reports/utils/selectStream.ts";
import type { ReportEntry, TreeNode } from "#entries";
import type { Printer } from "#reports/ports";

/**
 * `value` as JSON, `null` when JSON has no form for it, as in a list.
 *
 * @pure
 */
function stringifyValue(value: unknown): string {
  return JSON.stringify([value]).slice(1, -1);
}

interface JsonNode {
  readonly tag: string | undefined;
  readonly label: string;
  readonly children: readonly JsonNode[];
}

function readNodes(nodes: readonly TreeNode[]): JsonNode[] {
  return nodes.map((node) => {
    return {
      tag: node.tag,
      label: readReportText(node.label),
      children: readNodes(listChildNodes(node)),
    };
  });
}

function readFields(
  entry: Exclude<ReportEntry, { kind: "data" }>,
): Readonly<Record<string, unknown>> {
  switch (entry.kind) {
    case "line": {
      return {
        text: readReportText(entry.text),
        subject: entry.subject,
        detail: entry.detail,
        source: entry.source,
        fix: entry.fix === undefined ? undefined : readReportText(entry.fix),
      };
    }

    case "progress":
    case "title": {
      return { text: readReportText(entry.text) };
    }

    case "completion": {
      return {
        text: readReportText(entry.text),
        duration: entry.duration,
      };
    }

    case "list": {
      return { items: map(entry.items, readReportText) };
    }

    case "table": {
      return {
        title: entry.title === undefined
          ? undefined
          : readReportText(entry.title),
        columns: entry.columns,
        rows: map(entry.rows, ({ cells, depth }) => {
          return {
            cells: map(cells, readReportText),
            depth,
          };
        }),
      };
    }

    case "tree": {
      return {
        compact: entry.compact,
        nodes: readNodes(entry.nodes),
      };
    }

    case "stack": {
      return { trace: entry.trace };
    }

    default: {
      return { text: readReportText(readLaterEntry(entry satisfies never)) };
    }
  }
}

/**
 * Prints each entry as one JSON line, a data entry as its value; results and
 * completion lines go to stdout, the rest to stderr.
 */
export const jsonPrinter: Printer = {
  /** @printing */
  print(entry, kind) {
    const json = entry.kind === "data"
      ? stringifyValue(entry.value)
      : JSON.stringify({
          report: kind,
          kind: entry.kind,
          ...readFields(entry),
        });

    const stream = process[selectStream(kind)];

    stream.write(`${json}\n`);
  },
};
