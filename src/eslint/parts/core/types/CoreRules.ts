import type { Linter } from "eslint";

/**
 * The core's rules, by prefixed name, with the options each takes.
 */
export interface CoreRules {
  "extendo/no-eager-action"?: Linter.RuleEntry<[]>;
  "extendo/require-description"?: Linter.RuleEntry<[]>;
}
