import type { ReportText, TreeNode } from "#entries";

/**
 * How a printer paints the parts of an entry it lays out.
 */
export interface EntryPainter {
  /**
   * Paints reported text, its spans styled as the printer chooses.
   */
  text(text: ReportText): string;
  /**
   * The terminal columns `text` takes once painted.
   */
  measure(text: ReportText): number;
  /**
   * Paints a title: a title entry's or a table's.
   */
  heading(text: ReportText): string;
  /**
   * Paints the label of a tree node heading the group its children form.
   */
  group(text: ReportText): string;
  /**
   * Paints the label of a tree node standing for a tagged item.
   */
  item(text: ReportText): string;
  /**
   * Paints the identifier a tree node stands for.
   */
  tag(tag: string): string;
  /**
   * Lays out a node's fields and text as body lines `indent` columns in; absent,
   * they print as child nodes.
   */
  body?(node: TreeNode, indent: number): string[];
  /**
   * Who reads what the printer prints: `person` picks a data entry's `person`
   * entries when it has some.
   */
  readonly audience: "person" | "machine";
  /**
   * Whether trees branch every level, headings and tags joined to their branch,
   * their children past a badge's padding.
   */
  readonly spaced: boolean;
  /**
   * Paints the marks around reported text: glyphs, bullets and durations.
   */
  mark(mark: string): string;
}
