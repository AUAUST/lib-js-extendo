import { assemble, flatMap, map } from "@auaust/toolkit/array";
import { trimEnd } from "@auaust/toolkit/string";

import { indent } from "#reports/constants";
import { listChildNodes } from "#reports/utils/listChildNodes.ts";
import { readReportText } from "#reports/utils/readReportText.ts";
import type { TreeNode } from "#entries";
import type { EntryPainter } from "#reports/types";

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

/**
 * The lines of `nodes` and those below them, each led by `prefix` and its branch.
 *
 * @pure
 */
export function renderNodes(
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
