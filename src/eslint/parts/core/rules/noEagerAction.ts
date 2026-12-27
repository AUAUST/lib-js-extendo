import type { Rule, Scope, SourceCode } from "eslint";

import { filter, find, flatMap, some } from "@auaust/toolkit/array";

import { findProperty } from "#eslint/utils/findProperty.ts";
import { isExtendoSource } from "#eslint/utils/isExtendoSource.ts";
import { listDeclarerCalls } from "#eslint/utils/listDeclarerCalls.ts";
import { listImports } from "#eslint/utils/listImports.ts";

type Range = readonly [start: number, end: number];

/**
 * Tells whether `node` lies within `range`.
 */
function isWithin(node: { range?: Range | undefined }, range: Range): boolean {
  const [start, end] = node.range ?? [-1, -1];

  return start >= range[0] && end <= range[1];
}

/**
 * Tells whether a reference reads a value, not only a type, which its
 * parser tells.
 */
function readsValue(
  reference: Scope.Reference & { readonly isValueReference?: boolean },
): boolean {
  return reference.isValueReference !== false;
}

/**
 * Lists the reads of the values the file imports from outside extendo.
 */
function listOutsideReads(sourceCode: SourceCode): readonly Rule.Node[] {
  return filter(
    flatMap(
      flatMap(
        filter(listImports(sourceCode), ({ source }) => {
          return !isExtendoSource(source.value);
        }),
        (declaration) => {
          return sourceCode.getDeclaredVariables(declaration);
        },
      ),
      (variable) => {
        return variable.references;
      },
    ),
    readsValue,
  ).map(({ identifier }) => {
    return identifier as Rule.Node;
  });
}

/**
 * Finds the code of an action: the function given, the one of the file it names,
 * or the name itself when imported.
 */
function findBody(
  sourceCode: SourceCode,
  action: Rule.Node,
): Rule.Node | undefined {
  if (
    action.type === "FunctionExpression" ||
    action.type === "ArrowFunctionExpression"
  ) {
    return action;
  }

  if (action.type !== "Identifier") {
    return;
  }

  const definition = find(
    sourceCode.getScope(action).references,
    ({ identifier }) => identifier === action,
  )?.resolved?.defs[0];

  switch (definition?.type) {
    case "ImportBinding": {
      return action;
    }

    case "FunctionName": {
      return definition.node as Rule.Node;
    }

    case "Variable": {
      const { init } = definition.node;

      return init?.type === "FunctionExpression" ||
        init?.type === "ArrowFunctionExpression"
        ? (init as Rule.Node)
        : undefined;
    }

    default:
  }
}

/**
 * The rule reporting an action whose code loads with its declaration.
 */
export const noEagerAction: Rule.RuleModule = {
  meta: {
    type: "problem",
    docs: {
      description: "Load an action's code only once its command runs.",
    },
    messages: {
      eager: "`{{name}}` loads whenever this command is declared: import it within the action, with `await import(…)`.",
    },
    schema: [],
  },
  create(context) {
    const { sourceCode } = context;

    const dynamicImports: Rule.Node[] = [];

    return {
      "ImportExpression"(node) {
        dynamicImports.push(node);
      },
      "Program:exit"() {
        const calls = listDeclarerCalls(sourceCode, [
          "command",
          "forwardingCommand",
        ]);

        const reads = listOutsideReads(sourceCode);

        for (const { input } of calls) {
          const action = findProperty(input, "action");

          const range = (
            action && findBody(sourceCode, action.value as Rule.Node)?.range
          );

          if (!range || some(dynamicImports, (node) => isWithin(node, range))) {
            continue;
          }

          const read = find(reads, (node) => isWithin(node, range));

          if (read) {
            context.report({
              node: read,
              messageId: "eager",
              data: { name: sourceCode.getText(read) },
            });
          }
        }
      },
    };
  },
};
