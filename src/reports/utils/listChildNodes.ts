import { isString } from "@auaust/toolkit";
import { assemble } from "@auaust/toolkit/array";

import { listSpans } from "#reports/utils/listSpans.ts";
import type { ReportField, TreeNode } from "#entries";

function toFieldNode({ name, value, trailer }: ReportField): TreeNode {
  const closing = trailer === undefined
    ? []
    : [" (", ...listSpans(trailer), ")"];

  if (!isString(value) && "items" in value) {
    return {
      label: [...listSpans(name), ":", ...closing],
      children: value.items.map((item) => {
        return { label: item, children: [] };
      }),
    };
  }

  return {
    label: [...listSpans(name), ": ", ...listSpans(value), ...closing],
    children: [],
  };
}

/**
 * The nodes agents and JSON read under `node`: each field but those for people
 * as a node, its text, then its children.
 *
 * @pure
 */
export function listChildNodes({
  fields = [],
  text,
  children,
}: TreeNode): TreeNode[] {
  return assemble(
    fields
      .filter(({ audience }) => {
        return audience !== "person";
      })
      .map(toFieldNode),
    text !== undefined && [{ label: text, children: [] }],
    children,
  );
}
