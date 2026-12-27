import type { Rule, SourceCode } from "eslint";

import { first, last } from "@auaust/toolkit/array";

import { listDescriptions } from "#eslint/parts/core/utils/listDescriptions.ts";
import type { WrittenDescription } from "#eslint/parts/core/types";

const lowercaseStart = /^\s*\p{Ll}/u;
const sentenceEnd = /[.!?…]["'”’»)\]`]*\s*$/u;
const finalPeriod = /(?<!\.|\betc)\.\s*$/u;

/**
 * Tells whether a description, as far as it is written, is no sentence.
 */
function isFragment({ node, texts }: WrittenDescription): boolean {
  const end = last(texts) ?? "";
  const endsUnknown = node.type === "TemplateLiteral" && end === "";

  return (
    lowercaseStart.test(first(texts) ?? "") ||
    (!endsUnknown && !sentenceEnd.test(end))
  );
}

/**
 * Ends a command's description with a period, where one can follow its
 * last character.
 */
function addPeriod({ node, texts }: WrittenDescription): Rule.ReportFixer {
  return (fixer) => {
    const end = last(texts) ?? "";

    return node.range &&
      !sentenceEnd.test(end) &&
      /[\p{L}\p{N}`)"'\]]$/u.test(end)
      ? fixer.insertTextBeforeRange([node.range[1] - 1, node.range[1]], ".")
      : null;
  };
}

/**
 * Drops the period ending a parameter's description, where nothing follows it.
 */
function dropPeriod(
  { node }: WrittenDescription,
  sourceCode: SourceCode,
): Rule.ReportFixer {
  return (fixer) => {
    return node.range && /[^\\]\.["'`]$/u.test(sourceCode.getText(node))
      ? fixer.removeRange([node.range[1] - 2, node.range[1] - 1])
      : null;
  };
}

/**
 * The rule holding commands to sentences and their parameters to fragments. A
 * parameter's capital alone goes unreported, as it may start a name.
 */
export const descriptionStyle: Rule.RuleModule = {
  meta: {
    type: "suggestion",
    fixable: "code",
    docs: {
      description: "Describe commands with sentences, options and arguments with fragments.",
    },
    messages: {
      sentence: "Describe this command with a sentence: start it with a capital and end it with a period.",
      fragment: "Describe this {{declared}} with a fragment: drop its final period.",
    },
    schema: [],
  },
  create(context) {
    const { sourceCode } = context;

    return {
      Program() {
        for (const description of listDescriptions(sourceCode)) {
          const { declared, node, texts } = description;

          if (declared === "command") {
            if (isFragment(description)) {
              context.report({
                node,
                messageId: "sentence",
                fix: addPeriod(description),
              });
            }
          } else if (finalPeriod.test(last(texts) ?? "")) {
            context.report({
              node,
              messageId: "fragment",
              data: { declared },
              fix: dropPeriod(description, sourceCode),
            });
          }
        }
      },
    };
  },
};
