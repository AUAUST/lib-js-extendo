import type { ESLint, Linter, Rule } from "eslint";

import { map } from "@auaust/toolkit/array";
import { fromEntries, keys } from "@auaust/toolkit/object";

import {
  descriptionStyle,
  maxDescriptionLength,
  noEagerAction,
  noUnusableParameter,
  requireDescription,
} from "#eslint/parts/core";

import manifest from "#package.json" with { type: "json" };

interface Pack {
  readonly rules: Linter.RulesRecord;
}

const recommended: Readonly<Record<string, Rule.RuleModule>> = {
  "no-eager-action": noEagerAction,
  "no-unusable-parameter": noUnusableParameter,
  "require-description": requireDescription,
};

const preferences: Readonly<Record<string, Rule.RuleModule>> = {
  "description-style": descriptionStyle,
  "max-description-length": maxDescriptionLength,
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
 * The ESLint plugin holding programs to starting fast and reading clearly:
 * its `recommended` pack reports mistakes in what they declare, `preferences`
 * how they describe it.
 */
export const extendoPlugin: ESLint.Plugin & {
  readonly configs: Readonly<Record<"preferences" | "recommended", Pack>>;
} = {
  meta: {
    name: manifest.name,
    version: manifest.version,
    namespace: "extendo",
  },
  rules: {
    ...recommended,
    ...preferences,
  },
  configs: {
    recommended: createPack(recommended),
    preferences: createPack(preferences),
  },
};
