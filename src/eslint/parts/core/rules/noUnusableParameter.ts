import type { Rule } from "eslint";

import { isBoolean, isString } from "@auaust/toolkit";
import { flatMap, map } from "@auaust/toolkit/array";

import { isFlagName } from "#declarations";
import { findProperty } from "#eslint/utils/findProperty.ts";
import { isOpen } from "#eslint/utils/isOpen.ts";
import { listDeclarerCalls } from "#eslint/utils/listDeclarerCalls.ts";
import type { NodeOf } from "#eslint/types";

type Input = NodeOf<"ObjectExpression">;

type Item = Readonly<Pick<Rule.Node, "type">> | null;

type Parameters = ReadonlyMap<unknown, Input>;

interface Problem {
  readonly node: Rule.Node;
  readonly messageId: string;
  readonly data?: Record<string, string>;
}

/**
 * Lists what a property gives: the items of its list, or its only value.
 */
function listItems(input: Input, name: string): readonly Item[] {
  const value = findProperty(input, name)?.value;

  if (value === undefined) {
    return [];
  }

  return value.type === "ArrayExpression" ? value.elements : [value];
}

/**
 * Reads a flag of an argument, `undefined` when its value is not written there.
 */
function readFlag(input: Input, name: string): boolean | undefined {
  const value = findProperty(input, name)?.value;

  if (value === undefined) {
    return isOpen(input) ? undefined : false;
  }

  return !isOpen(input) && value.type === "Literal" && isBoolean(value.value)
    ? value.value
    : undefined;
}

/**
 * Names why no value can reach, or omit, the argument following `earlier`.
 */
function findMisplacement(
  earlier: Input,
  later: Input,
): "afterOptional" | "afterVariadic" | undefined {
  if (readFlag(earlier, "variadic") === true) {
    return "afterVariadic";
  }

  return readFlag(earlier, "optional") === true &&
    readFlag(later, "optional") === false
    ? "afterOptional"
    : undefined;
}

/**
 * Lists the arguments of a command that the one before them makes unusable,
 * `parameters` holding what each call declares.
 */
function listMisplaced(
  command: Input,
  parameters: Parameters,
): readonly Problem[] {
  const declared = listItems(command, "arguments");

  return flatMap(declared.slice(1), (node, index) => {
    const earlier = parameters.get(declared[index]);
    const later = parameters.get(node);
    const messageId = earlier && later && findMisplacement(earlier, later);

    return messageId ? [{ node: node as Rule.Node, messageId }] : [];
  });
}

/**
 * Lists the conflicts of a command's options that no option can match, whatever
 * the command and the run's extensions declare.
 */
function listImpossibleConflicts(
  command: Input,
  parameters: Parameters,
): readonly Problem[] {
  const options = flatMap(listItems(command, "options"), (node) => {
    const option = parameters.get(node);

    return option && !isOpen(option) ? [option] : [];
  });

  const conflicts = flatMap(options, (option) => {
    return listItems(option, "conflicts");
  }) as readonly (Rule.Node | null)[];

  return flatMap(conflicts, (node) => {
    return node?.type === "Literal" &&
      isString(node.value) &&
      !isFlagName(node.value)
      ? [
          {
            node,
            messageId: "conflict",
            data: { name: JSON.stringify(node.value) },
          },
        ]
      : [];
  });
}

/**
 * The rule reporting parameters the engine refuses once their command resolves,
 * where the declaration alone proves it.
 */
export const noUnusableParameter: Rule.RuleModule = {
  meta: {
    type: "problem",
    docs: {
      description: "Declare arguments values can reach, and conflicts options can match.",
    },
    messages: {
      afterVariadic: "No value reaches this argument: the variadic one before it takes every value left.",
      afterOptional: "This required argument makes the optional one before it impossible to omit: put it first, or make it optional.",
      conflict: "No option can be named {{name}}: name the other option by its long flag, without its dashes.",
    },
    schema: [],
  },
  create(context) {
    const { sourceCode } = context;

    return {
      Program() {
        const parameters: Parameters = new Map(
          map(
            listDeclarerCalls(sourceCode, ["argument", "option"]),
            ({ node, input }) => [node, input] as const,
          ),
        );

        const commands = listDeclarerCalls(sourceCode, ["command"]);

        for (const { input } of commands) {
          if (isOpen(input)) {
            continue;
          }

          for (const problem of [
            ...listMisplaced(input, parameters),
            ...listImpossibleConflicts(input, parameters),
          ]) {
            context.report(problem);
          }
        }
      },
    };
  },
};
