import type { Rule, SourceCode } from "eslint";

import { isString } from "@auaust/toolkit";
import { map } from "@auaust/toolkit/array";

import { listDeclarations } from "#eslint/parts/core/utils/listDeclarations.ts";
import { findProperty } from "#eslint/utils/findProperty.ts";
import type { WrittenDescription } from "#eslint/parts/core/types";

/**
 * Reads a literal or template, `undefined` for any other expression.
 */
function readWritten(
  node: Rule.Node | undefined,
): Pick<WrittenDescription, "node" | "texts"> | undefined {
  if (node?.type === "Literal" && isString(node.value)) {
    return { node, texts: [node.value] };
  }

  if (node?.type === "TemplateLiteral") {
    return {
      node,
      texts: map(node.quasis, ({ value }) => {
        return value.cooked ?? value.raw;
      }),
    };
  }
}

/**
 * Lists the descriptions the file writes for commands, options and arguments,
 * those built any other way left out.
 *
 * @pure
 */
export function listDescriptions(
  sourceCode: SourceCode,
): readonly WrittenDescription[] {
  const descriptions: WrittenDescription[] = [];

  for (const { declared, input } of listDeclarations(sourceCode)) {
    const written = readWritten(
      findProperty(input, "description")?.value as Rule.Node | undefined,
    );

    if (written) {
      descriptions.push({ declared, ...written });
    }
  }

  return descriptions;
}
