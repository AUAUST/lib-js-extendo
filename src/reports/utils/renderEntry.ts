import { isString } from "@auaust/toolkit";
import {
  assemble,
  filter,
  flatMap,
  join,
  last,
  map,
} from "@auaust/toolkit/array";
import { max } from "@auaust/toolkit/math";
import {
  repeat,
  split,
  trim,
  trimEnd,
  trimStart,
} from "@auaust/toolkit/string";

import {
  formatDuration,
  joinReportText,
  listSpans,
  styled,
  type LineEntry,
  type ReportEntry,
  type ReportText,
  type TableEntry,
  type TreeNode,
} from "#entries";
import { listChildNodes } from "#reports/utils/listChildNodes.ts";
import { readLaterEntry } from "#reports/utils/readLaterEntry.ts";
import { readReportText } from "#reports/utils/readReportText.ts";
import type { EntryPainter } from "#reports/types";

const indent = "  ";

const glyphs = {
  compact: {
    branch: "├ ",
    last: "└ ",
    through: "│ ",
    after: "  ",
  },
  ruled: {
    branch: "├─ ",
    last: "└─ ",
    through: "│  ",
    after: "   ",
  },
} as const;

type Parent = "top" | "heading" | "item";

function joinLead(lead: string, set: boolean): string {
  return set ? lead.replace(/ $/u, "") : lead;
}

function renderLabel(
  { label, heading = false, tag }: TreeNode,
  painter: EntryPainter,
): string {
  if (tag === undefined) {
    return heading ? painter.group(label) : painter.text(label);
  }

  const badge = heading ? painter.group(tag) : painter.tag(tag);

  return readReportText(label) === ""
    ? badge
    : `${badge} ${painter.item(label)}`;
}

function hasBody(node: TreeNode, painter: EntryPainter): boolean {
  return (painter.body?.(node, 0) ?? []).length > 0;
}

/**
 * Whether a blank line sets `node` apart from what prints before it: `previous`,
 * its earlier sibling, or else the parent it is `under`.
 *
 * @pure
 */
function isGapped(
  node: TreeNode,
  previous: TreeNode | undefined,
  under: Parent,
  painter: EntryPainter,
): boolean {
  const { heading = false } = node;

  if (!painter.spaced) {
    return false;
  }

  return previous === undefined
    ? under === "heading" || (under === "item" && heading)
    : heading || hasBody(node, painter) || hasBody(previous, painter);
}

function renderBody(
  node: TreeNode,
  {
    prefix,
    trunk,
    branched,
  }: {
    prefix: string;
    /**
     * The line leading to the node's children, drawn beside its body.
     */
    trunk: string;
    branched: boolean;
  },
  painter: EntryPainter,
): string[] {
  const body = painter.body?.(node, prefix.length + indent.length) ?? [];

  const lead = `${painter.mark(`${prefix}${trunk}`)}${indent.slice(trunk.length)}`;

  const gapped = (
    painter.spaced && node.heading === true && !branched && body.length > 0
  );

  return assemble(
    gapped && [painter.mark(trimEnd(`${prefix}${trunk}`))],
    map(body, (line) => {
      return `${lead}${line}`;
    }),
  );
}

function renderNodes(
  nodes: readonly TreeNode[],
  {
    compact,
    branched,
    prefix,
    under,
  }: {
    compact: boolean;
    branched: boolean;
    prefix: string;
    under: Parent;
  },
  painter: EntryPainter,
): string[] {
  const {
    branch,
    last,
    through,
    after,
  } = glyphs[compact || painter.spaced ? "compact" : "ruled"];

  const gap = painter.mark(trimEnd(branched ? `${prefix}${through}` : prefix));

  return flatMap(nodes, (node, index) => {
    const { heading = false, tag, children } = node;

    const isLast = index === nodes.length - 1;

    const set = painter.spaced && (heading || tag !== undefined);

    const lead = branched ? `${prefix}${isLast ? last : branch}` : prefix;

    const nested = branched ? `${prefix}${isLast ? after : through}` : prefix;

    const childPrefix = set && !branched ? `${nested} ` : nested;

    const childrenBranched = painter.spaced || !compact || !branched;

    const gapped = isGapped(node, nodes[index - 1], under, painter);

    const trunk = children.length > 0 && childrenBranched ? through : "";

    return assemble(
      gapped && [gap],
      [`${painter.mark(joinLead(lead, set))}${renderLabel(node, painter)}`],
      renderBody(
        node,
        {
          prefix: childPrefix,
          trunk,
          branched,
        },
        painter,
      ),
      renderNodes(
        painter.body === undefined ? listChildNodes(node) : children,
        {
          compact,
          branched: childrenBranched,
          prefix: childPrefix,
          under: heading ? "heading" : "item",
        },
        painter,
      ),
    );
  });
}

/**
 * `text` on one line, a space standing for its line breaks and what
 * surrounds them.
 *
 * @pure
 */
function joinLines(text: string): string {
  const [first = "", ...others] = split(text, "\n");
  const lastLine = last(others);

  const middle = map(others.slice(0, -1), (line) => trim(line));

  return lastLine === undefined
    ? first
    : join(
        [
          trimEnd(first),
          ...filter(middle, (line) => line !== ""),
          trimStart(lastLine),
        ],
        " ",
      );
}

function flattenLines(text: ReportText): ReportText {
  return listSpans(text).map((span) => {
    return isString(span)
      ? joinLines(span)
      : { ...span, text: joinLines(span.text) };
  });
}

function renderTable(
  { title, columns, rows }: TableEntry,
  painter: EntryPainter,
): string[] {
  const cells = map(rows, ({ cells: row, depth = 0 }) => {
    return map(row, flattenLines).map((cell, column) => {
      const lead = column === 0 ? repeat(indent, depth) : "";

      return {
        width: lead.length + painter.measure(cell),
        painted: `${lead}${painter.text(cell)}`,
      };
    });
  });

  const widths = map(columns, (_column, index) => {
    return cells.reduce((widest, row) => {
      return max(widest, row[index]?.width ?? 0);
    }, 0);
  });

  const prefix = title === undefined ? "" : indent;

  const lines = map(cells, (row) => {
    const padded = map(row, ({ width, painted }, index) => {
      const padding = repeat(" ", (widths[index] ?? 0) - width);

      return columns[index]?.align === "end"
        ? `${padding}${painted}`
        : `${painted}${padding}`;
    });

    return trimEnd(`${prefix}${join(padded, indent)}`);
  });

  return title === undefined ? lines : [painter.heading(title), ...lines];
}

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
