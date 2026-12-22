import type { TreeEntry, TreeNode } from "#entries/types";

/**
 * A tree entry of `nodes`.
 *
 * @pure
 */
export function treeEntry(
  nodes: readonly TreeNode[],
  {
    compact = false,
  }: {
    /**
     * Whether the tree trades nesting marks for density.
     */
    compact?: boolean;
  } = {},
): TreeEntry {
  return {
    kind: "tree",
    nodes,
    compact,
  };
}
