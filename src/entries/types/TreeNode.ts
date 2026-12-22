import type { ReportField } from "#entries/types/ReportField.ts";
import type { ReportText } from "#entries/types/ReportText.ts";

/**
 * A tree node: its label, the fields and text forming its body and the
 * nodes it holds.
 */
export interface TreeNode {
  readonly label: ReportText;
  readonly children: readonly TreeNode[];
  /**
   * The fields the node holds before its children.
   */
  readonly fields?: readonly ReportField[];
  /**
   * A paragraph closing the node's body, after its fields.
   */
  readonly text?: ReportText;
  /**
   * Whether the label names the group its children form, rather than an item.
   */
  readonly heading?: boolean;
  /**
   * The identifier the node stands for, printed before its label: as the
   * group's name on a heading.
   */
  readonly tag?: string;
}
