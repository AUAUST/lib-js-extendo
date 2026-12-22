import { defineConfig } from "@auaust/engrenage/config";
import { constants } from "@auaust/engrenage/roles";

export default defineConfig({
  preset: "library",
  visibility: "private",
  github: {
    labels: {
      Commands: "Declaring commands, arguments, options and programs, eagerly or lazily, and mounting them.",
      Delivery: "CI workflows, changesets, versions, changelogs and publishing.",
      Dependencies: "Dependencies and their upgrades, `@auaust/engrenage` included.",
      Discovery: "Finding programs in directories and mounting them as commands.",
      Documentation: "Public documentation: README, JSDoc and contract docs.",
      Extensions: "The extension contract and the extensions shipped: help, version, chaining, verbosity and others.",
      Linting: "Lint rules and conventions, other than structure boundaries.",
      Metalbrain: "Instruction content and agent records: AGENTS.md sections, rule files, skills, backlog and logs.",
      Packaging: "Build outputs, entries and exports, the emitted manifest and bundling.",
      Protocol: "What crosses copies of the package: declaration kinds, shared run context and protocol version.",
      Reports: "What a run reports: the reporter, report entries, styled text and the printers rendering them.",
      Runs: "Running a program: routing, parsing, launch, run context, usage errors and failures.",
      Scenarios: "Output scenarios: their detection, the choice of one and the printer bound to each.",
      Startup: "What a program loads and when: start time, lazy loading and each entry's load limits.",
      Structure: "Namespaces, domains, roles, aliases, barrels, project maps and import boundaries.",
      Testing: "The public testing entry: captured runs for the tests of programs built on the package.",
      Tests: "The package's own test suites, their layout, helpers and fixtures.",
      Typing: "Type-level contracts and compiler settings: inference, precision, overloads and tsconfig.",
    },
  },
  format: {
    maxCognitiveComplexity: 15,
  },
  packageScripts: {
    exclude: ["ci:publish"],
  },
  environments: {
    src: {
      execution: { globals: "node", syntax: 24 },
    },
  },
  src: {
    roles: [constants({ subpath: false })],
    structure: {
      purpose: "The published library, within the Compass.",
      layers: [
        "entries",
        "reports",
        "scenarios",
        "core",
        "extensions",
        "discovery",
        "defaults",
        "launch",
        "testing",
      ],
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
