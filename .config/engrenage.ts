import { defineConfig } from "@auaust/engrenage/config";
import { constants, role } from "@auaust/engrenage/roles";

const declarers = role({
  name: "declarers",
  purpose: "Builders of the declarations a program is made of.",
  exports: "named-match",
  effects: "confined",
});

const plugins = role({
  name: "plugins",
  purpose: "Plugins for consumers' tools, each the default export of its domain's entry.",
  exports: "named-match",
  effects: { evaluation: "confined", invocation: "effectful" },
});

const rules = role({
  name: "rules",
  purpose: "Lint rules, one per module.",
  exports: "named-match",
  effects: { evaluation: "confined", invocation: "effectful" },
});

export default defineConfig({
  preset: "library",
  visibility: "private",
  extensions: ["@auaust/toolkit"],
  environments: {
    src: {
      execution: { globals: "node", syntax: 24 },
    },
  },
  src: {
    roles: [constants({ subpath: false }), declarers, plugins, rules],
    structure: {
      purpose: "The published library, within the Compass.",
      layers: [
        "executables",
        "entries",
        "reports",
        "scenarios",
        "declarations",
        "engine",
        "extensions",
        "discovery",
        "defaults",
        "launch",
        "testing",
        "eslint",
        "agents",
      ],
    },
  },
  data: {
    exports: {
      "./metalbrain/guides/*.md": "data/metalbrain/guides/*.md",
    },
  },
  tests: {
    structure: {
      purpose: "Behavior tests of the library, run against source and build.",
    },
    mirror: true,
  },
  tooling: {
    structure: {
      purpose: "Tooling of the repository itself, never published.",
    },
  },
  github: {
    repositories: {
      extendo: {
        repository: "AUAUST/lib-js-extendo",
        visibility: "public",
      },
      engrenage: {
        repository: "AUAUST/lib-js-engrenage",
        visibility: "public",
      },
      metalbrain: {
        repository: "AUAUST/lib-js-metalbrain",
        visibility: "public",
      },
      toolkit: {
        repository: "AUAUST/lib-js-toolkit",
        visibility: "public",
      },
    },
  },
  agents: {
    preferred: ["claude"],
    attribution: false,
  },
});
