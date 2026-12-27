import type { SourceCode } from "eslint";

import { flatMap, map } from "@auaust/toolkit/array";
import { entries } from "@auaust/toolkit/object";

import { listDeclarerCalls } from "#eslint/utils/listDeclarerCalls.ts";
import type { DeclarationCall } from "#eslint/parts/core/types";

const declarers: Readonly<
  Record<DeclarationCall["declared"], readonly string[]>
> = {
  command: ["command", "forwardingCommand"],
  option: ["option"],
  argument: ["argument"],
};

/**
 * Lists the commands, options and arguments the file declares.
 *
 * @pure
 */
export function listDeclarations(
  sourceCode: SourceCode,
): readonly DeclarationCall[] {
  return flatMap(entries(declarers), ([declared, names]) => {
    return map(listDeclarerCalls(sourceCode, names), (call) => {
      return { ...call, declared };
    });
  });
}
