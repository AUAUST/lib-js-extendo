import { assemble } from "@auaust/toolkit/array";
import { max } from "@auaust/toolkit/math";

import {
  formatDuration,
  type ReportEntry,
  type TableEntry,
  type TreeNode,
} from "#entries";
import { listChildNodes } from "#reports/utils/listChildNodes.ts";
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
    under: "top" | "heading" | "item";
  },
  painter: EntryPainter,
): string[] {
  const {
    branch,
    last,
    through,
    after,
  } = glyphs[compact || painter.spaced ? "compact" : "ruled"];

  const gap = painter.mark(
    (branched ? `${prefix}${through}` : prefix).trimEnd(),
  );

  // @debt a node whose fields are all for machines still counts as bodied, spacing it apart in rich trees though its body prints no line
  function hasBody(node: TreeNode | undefined): boolean {
    return (
      painter.body !== undefined &&
      ((node?.fields ?? []).length > 0 || node?.text !== undefined)
    );
  }

  return nodes.flatMap((node, index) => {
    const { heading = false, tag, children } = node;

    const isLast = index === nodes.length - 1;

    const set = painter.spaced && (heading || tag !== undefined);

    const lead = branched ? `${prefix}${isLast ? last : branch}` : prefix;

    const nested = branched ? `${prefix}${isLast ? after : through}` : prefix;

    const childPrefix = set && !branched ? `${nested} ` : nested;

    const childrenBranched = painter.spaced || !compact || !branched;

    const gapped = (
      painter.spaced &&
      (index > 0
        ? heading || hasBody(node) || hasBody(nodes[index - 1])
        : under === "heading" || (under === "item" && heading))
    );

    const body = painter.body?.(node, childPrefix.length + indent.length) ?? [];

    const trunk = children.length > 0 && childrenBranched ? through : "";

    const bodyPrefix = `${painter.mark(`${childPrefix}${trunk}`)}${indent.slice(trunk.length)}`;

    const bodyGapped = (
      painter.spaced && heading && !branched && body.length > 0
    );

    return assemble(
      gapped && [gap],
      [`${painter.mark(joinLead(lead, set))}${renderLabel(node, painter)}`],
      bodyGapped && [painter.mark(`${childPrefix}${trunk}`.trimEnd())],
      body.map((line) => {
        return `${bodyPrefix}${line}`;
      }),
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

function renderTable(
  { title, columns, rows }: TableEntry,
  painter: EntryPainter,
): string[] {
  const cells = rows.map(({ cells: row, depth = 0 }) => {
    return row.map((cell, column) => {
      const lead = column === 0 ? indent.repeat(depth) : "";

      return {
        width: lead.length + readReportText(cell).length,
        painted: `${lead}${painter.text(cell)}`,
      };
    });
  });

  const widths = columns.map((_column, index) => {
    return max(
      0,
      ...cells.map((row) => {
        return row[index]?.width ?? 0;
      }),
    );
  });

  const prefix = title === undefined ? "" : indent;

  const lines = cells.map((row) => {
    const padded = row.map(({ width, painted }, index) => {
      const padding = " ".repeat((widths[index] ?? 0) - width);

      return columns[index]?.align === "end"
        ? `${padding}${painted}`
        : `${painted}${padding}`;
    });

    return `${prefix}${padded.join(indent)}`.trimEnd();
  });

  return title === undefined ? lines : [painter.heading(title), ...lines];
}

/**
 * The lines `entry` prints as `painter` paints them: nothing for an entry
 * holding no item, row or node.
 *
 * @pure
 */
export function renderEntry(
  entry: ReportEntry,
  painter: EntryPainter,
): string[] {
  switch (entry.kind) {
    case "line": {
      const text = painter.text(entry.text);

      const line = entry.source === undefined
        ? text
        : `${painter.text([{ text: entry.source, style: "path" }])}: ${text}`;

      return [
        entry.fix === undefined
          ? line
          : `${line}\n${indent}${painter.text(entry.fix)}`,
      ];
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
      return entry.items.map((item) => {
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

      return entries.flatMap((content) => {
        return renderEntry(content, painter);
      });
    }
  }
}
