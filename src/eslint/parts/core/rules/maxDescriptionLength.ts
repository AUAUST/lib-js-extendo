import type { Rule } from "eslint";

import { join } from "@auaust/toolkit/array";

import { listDescriptions } from "#eslint/parts/core/utils/listDescriptions.ts";

/**
 * The rule reporting a description too long to choose from in a list, counting
 * only what a template writes itself.
 */
export const maxDescriptionLength: Rule.RuleModule = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Keep descriptions short enough to choose from in help.",
    },
    messages: {
      long: "This description holds {{length}} characters, over {{max}}: keep what tells this {{declared}} from the others, and move the rest to the command's `helpNotes`, from `@auaust/extendo/help`.",
    },
    schema: [
      {
        type: "integer",
        minimum: 1,
      },
    ],
    defaultOptions: [120],
  },
  create(context) {
    const [max] = context.options as [number];

    return {
      Program() {
        const descriptions = listDescriptions(context.sourceCode);

        for (const { declared, node, texts } of descriptions) {
          const { length } = join(texts, "");

          if (length > max) {
            context.report({
              node,
              messageId: "long",
              data: {
                declared,
                length: String(length),
                max: String(max),
              },
            });
          }
        }
      },
    };
  },
};
