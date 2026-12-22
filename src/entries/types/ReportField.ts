import type { FieldItems } from "#entries/types/FieldItems.ts";
import type { ReportText } from "#entries/types/ReportText.ts";

/**
 * A named value in a tree node's body: an aligned block for people, content
 * first; for agents and JSON, a `name: value (trailer)` child node.
 */
export interface ReportField {
  readonly name: ReportText;
  readonly value: ReportText | FieldItems;
  /**
   * `content`: prose a person reads, wrapped, its backtick spans painted as code;
   * `reference`: technical lines, sites or metadata, kept whole.
   */
  readonly role: "content" | "reference";
  /**
   * A qualifier closing the value, such as `repeatable`.
   */
  readonly trailer?: ReportText;
  /**
   * `person`: only people, summarising `machine` fields; `machine`: only agents
   * and JSON; absent: everyone.
   */
  readonly audience?: "person" | "machine";
}
