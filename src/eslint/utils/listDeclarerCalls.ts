import type { Rule, SourceCode } from "eslint";

import { filter, flatMap, includes } from "@auaust/toolkit/array";

import { isExtendoSource } from "#eslint/utils/isExtendoSource.ts";
import { listImports } from "#eslint/utils/listImports.ts";
import type { DeclarerCall, NodeOf } from "#eslint/types";

type Specifier = NodeOf<"ImportDeclaration">["specifiers"][number];

/**
 * Reads what `identifier` names of the module `specifier` imports from: the
 * expression reaching the export, and the export's name.
 */
function readExport(
  specifier: Specifier,
  identifier: Rule.Node,
): { readonly name: string; readonly node: Rule.Node } | undefined {
  if (specifier.type === "ImportSpecifier") {
    const { imported } = specifier;

    return {
      name: imported.type === "Identifier"
        ? imported.name
        : String(imported.value),
      node: identifier,
    };
  }

  const { parent } = identifier;

  return specifier.type === "ImportNamespaceSpecifier" &&
    parent?.type === "MemberExpression" &&
    parent.object === identifier &&
    !parent.computed &&
    parent.property.type === "Identifier"
    ? {
        name: parent.property.name,
        node: parent,
      }
    : undefined;
}

/**
 * Lists the calls of `declarers`, by the names extendo exports them under, that
 * the file makes with an object literal; a wrapper's own calls are not among them.
 *
 * @pure
 */
export function listDeclarerCalls(
  sourceCode: SourceCode,
  declarers: readonly string[],
): readonly DeclarerCall[] {
  const specifiers = flatMap(
    filter(listImports(sourceCode), ({ source }) => {
      return isExtendoSource(source.value);
    }),
    (declaration) => declaration.specifiers,
  );

  return specifiers.flatMap((specifier) => {
    const references = flatMap(
      sourceCode.getDeclaredVariables(specifier),
      (variable) => variable.references,
    );

    return references.flatMap(({ identifier }): DeclarerCall[] => {
      const reached = readExport(specifier, identifier as Rule.Node);

      if (reached === undefined || !includes(declarers, reached.name)) {
        return [];
      }

      const { name: declarer, node: callee } = reached;
      const { parent: call } = callee;

      if (call?.type !== "CallExpression" || call.callee !== callee) {
        return [];
      }

      const [input] = call.arguments;

      return input?.type === "ObjectExpression"
        ? [
            {
              declarer,
              node: call,
              input: input as NodeOf<"ObjectExpression">,
            },
          ]
        : [];
    });
  });
}
