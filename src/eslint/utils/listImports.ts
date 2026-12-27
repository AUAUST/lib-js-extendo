import type { SourceCode } from "eslint";

import type { NodeOf } from "#eslint/types";

/**
 * Lists the file's import declarations.
 *
 * @pure
 */
export function listImports(
  sourceCode: SourceCode,
): readonly NodeOf<"ImportDeclaration">[] {
  return sourceCode.ast.body.filter((node) => {
    return node.type === "ImportDeclaration";
  }) as NodeOf<"ImportDeclaration">[];
}
