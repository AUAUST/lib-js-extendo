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
          {
            name: "entries",
            test: /\/src\/entries\/.*(?<!\.d)\.ts$/u,
          },
          {
            name: "reports",
            test: /\/src\/reports\/(?:constants|adapters\/densePrinter|operations\/.*|utils\/(?:listChildNodes|measureColumns|read.*|render.*|selectStream))(?<!\.d)\.ts$/u,
          },
          {
            name: "engine",
            test: /\/src\/engine\/(?!operations\/(?:measure|resolve|run)Chain).*(?<!\.d)\.ts$/u,
          },
        ],
      },
    },
  },
);
