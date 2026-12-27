import type { Rule } from "eslint";

import { listDeclarations } from "#eslint/parts/core/utils/listDeclarations.ts";
import { findProperty } from "#eslint/utils/findProperty.ts";
import { isOpen } from "#eslint/utils/isOpen.ts";

/**
 * The rule reporting a command, option or argument declared without a description.
 */
export const requireDescription: Rule.RuleModule = {
  meta: {
    type: "problem",
    docs: {
      description: "Describe each command, option and argument.",
    },
    messages: {
      missing: "Give this {{declared}} a `description`: help lists it without one.",
    },
    schema: [],
  },
  create(context) {
    return {
      Program() {
        const declarations = listDeclarations(context.sourceCode);

        for (const { declared, node, input } of declarations) {
          if (!isOpen(input) && !findProperty(input, "description")) {
            context.report({
              node: node.callee,
              messageId: "missing",
              data: { declared },
            });
          }
        }
      },
    };
  },
};
