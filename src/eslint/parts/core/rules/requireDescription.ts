import type { Rule } from "eslint";

import { some } from "@auaust/toolkit/array";
import { keys } from "@auaust/toolkit/object";

import { findProperty } from "#eslint/utils/findProperty.ts";
import { listDeclarerCalls } from "#eslint/utils/listDeclarerCalls.ts";
import type { NodeOf } from "#eslint/types";

const declared: Readonly<Record<string, string>> = {
  command: "command",
  forwardingCommand: "command",
  option: "option",
  argument: "argument",
};

/**
 * Tells whether an object literal may hold keys its source does not name.
 */
function isOpen({ properties }: NodeOf<"ObjectExpression">): boolean {
  return some(properties, (property) => {
    return property.type === "SpreadElement" || property.computed;
  });
}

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
        const calls = listDeclarerCalls(context.sourceCode, keys(declared));

        for (const { declarer, node, input } of calls) {
          if (!isOpen(input) && !findProperty(input, "description")) {
            context.report({
              node: node.callee,
              messageId: "missing",
              data: { declared: declared[declarer] ?? declarer },
            });
          }
        }
      },
    };
  },
};
