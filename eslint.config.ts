import { defineEslintConfig } from "@auaust/engrenage/eslint";
import { map } from "@auaust/toolkit/array";
import toolkit from "@auaust/toolkit/eslint";
import { fromEntries, keys } from "@auaust/toolkit/object";

const { preferences, "preferences-type-checked": typed } = toolkit.configs;

const preferenceRules = keys({ ...preferences.rules, ...typed.rules });

const packageFreeFiles = ["src/launch/**/*.ts"];

export default defineEslintConfig.at(import.meta.url)(
  {},
  {
    files: ["src/entry.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(?:#|\\./|@auaust/extendo/)eslint(?:/|$)",
              message: "A run never loads lint: only its own entry gives the plugin.",
            },
          ],
        },
      ],
    },
  },
  {
    files: packageFreeFiles,
    rules: fromEntries(map(preferenceRules, (rule) => [rule, "off"] as const)),
  },
  {
    files: ["**/*.ts"],
    ignores: packageFreeFiles,
    rules: fromEntries(map(preferenceRules, (rule) => [rule, "info"] as const)),
  },
);
