import { defineTsdownConfig } from "@auaust/engrenage/tsdown";

export default defineTsdownConfig.at(import.meta.url)(
  {},
  {
    outputOptions: {
      codeSplitting: {
        groups: [
          {
            name: "toolkit",
            test: /\/@auaust\/toolkit\/.*\.mjs$/u,
          },
          {
            name: "declarations",
            test: /\/src\/declarations\/.*(?<!\.d)\.ts$/u,
          },
        ],
      },
    },
  },
);
