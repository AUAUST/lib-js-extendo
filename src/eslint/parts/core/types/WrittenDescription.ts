import type { DeclarationCall } from "#eslint/parts/core/types/DeclarationCall.ts";
import type { NodeOf } from "#eslint/types";

/**
 * A description written as a literal or a template.
 */
export interface WrittenDescription extends Pick<DeclarationCall, "declared"> {
  readonly node: NodeOf<"Literal" | "TemplateLiteral">;
  /**
   * The texts it writes, in order: one, or those around a template's expressions.
   */
  readonly texts: readonly string[];
}
