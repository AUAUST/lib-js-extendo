import type { NodeOf } from "#eslint/types/NodeOf.ts";

/**
 * A call of one of extendo's declarers given an object literal.
 */
export interface DeclarerCall {
  /**
   * The declarer's exported name, whatever the file names it.
   */
  readonly declarer: string;
  readonly node: NodeOf<"CallExpression">;
  readonly input: NodeOf<"ObjectExpression">;
}
