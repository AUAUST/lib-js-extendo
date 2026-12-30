import { defineTsdownConfig } from "@auaust/engrenage/tsdown";
import { flatMap } from "@auaust/toolkit/array";
import { values } from "@auaust/toolkit/object";

import { collectNotices } from "#tooling/notices";

export default defineTsdownConfig.at(import.meta.url)(
  {},
  {
    plugins: [
      {
        name: "extendo:notices",
        generateBundle(_options, bundle) {
          this.emitFile({
            type: "asset",
            fileName: "THIRD-PARTY-NOTICES.txt",
            source: collectNotices(
              flatMap(values(bundle), (output) => {
                return output.type === "chunk" ? output.moduleIds : [];
              }),
            ),
          });
        },
      },
    ],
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
