import type { Linter } from "eslint";

/**
 * The core's rules, by prefixed name, with the options each takes.
 */
export interface CoreRules {
  "extendo/description-style"?: Linter.RuleEntry<[]>;
  "extendo/max-description-length"?: Linter.RuleEntry<[max?: number]>;
  "extendo/no-eager-action"?: Linter.RuleEntry<[]>;
  "extendo/no-unusable-parameter"?: Linter.RuleEntry<[]>;
  "extendo/require-description"?: Linter.RuleEntry<[]>;
}
