import { defineConfig } from "@auaust/engrenage/config";

export default defineConfig({
  preset: "library",
  visibility: "private",
  packageScripts: {
    exclude: ["ci:publish"],
  },
  environments: {
    src: {
      execution: { globals: "node", syntax: 24 },
    },
  },
  src: {
    structure: {
      purpose: "The published library, within the Compass.",
    },
  },
  tests: {
    structure: {
      purpose: "Behavior tests of the library, run against source and build.",
    },
    mirror: true,
  },
  agents: {
    preferred: ["claude"],
    attribution: false,
    compass: "Extendo provides what any program needs to declare commands, run them and report their output, from a small engine and parts each program picks, replaces or adds, loading only what a run uses.",
  },
});
