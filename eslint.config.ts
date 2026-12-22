import { defineEslintConfig } from "@auaust/engrenage/eslint";

export default defineEslintConfig.at(import.meta.url)(
  {},
  {
    // @debt these six functions need splitting to fit both limits
    files: [
      "src/core/factories/createCommandLookup.ts",
      "src/core/factories/createStepReader.ts",
      "src/core/operations/parseCommandTokens.ts",
      "src/core/operations/resolveInvocation.ts",
      "src/core/operations/runProgram.ts",
      "src/reports/adapters/createRichPrinter.ts",
    ],
    rules: {
      "auaust/cognitive-complexity": "off",
      "auaust/max-lines-per-function": "off",
    },
  },
);
