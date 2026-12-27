import type { ESLint, Linter, Rule } from "eslint";

import { map } from "@auaust/toolkit/array";
import { fromEntries, keys } from "@auaust/toolkit/object";

import { noEagerAction, requireDescription } from "#eslint/parts/core";

import manifest from "#package.json" with { type: "json" };

interface Pack {
  readonly rules: Linter.RulesRecord;
}

const recommended: Readonly<Record<string, Rule.RuleModule>> = {
  "no-eager-action": noEagerAction,
  "require-description": requireDescription,
};

/**
 * Groups rules in a pack reporting each as an error.
 *
 * @pure
 */
function createPack(rules: Readonly<Record<string, Rule.RuleModule>>): Pack {
  return {
    rules: fromEntries(
      map(keys(rules), (name): [string, Linter.RuleSeverity] => {
        return [`extendo/${name}`, "error"];
      }),
    ),
  };
}

/**
 * The ESLint plugin holding programs to starting fast and reading clearly: its
 * `recommended` pack reports mistakes in what they declare.
 */
export const extendoPlugin: ESLint.Plugin & {
  readonly configs: Readonly<Record<"recommended", Pack>>;
} = {
  meta: {
    name: manifest.name,
    version: manifest.version,
    namespace: "extendo",
  },
  rules: {
    ...recommended,
  },
  configs: {
    recommended: createPack(recommended),
  },
};
