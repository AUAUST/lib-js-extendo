import { freeze } from "@auaust/toolkit/object";
import type { InstructionDefinition } from "@auaust/metalbrain/instructions";

/**
 * What the package contributes to the agents of a project listing it.
 */
export const agentContributions = freeze({
  instructions: {
    version: "2.2",
    entries: [
      {
        kind: "guide",
        name: "cli",
        title: "Create a command-line program",
        description: "Before creating, extending or splitting a command-line program with extendo, or finding why one starts slowly.",
        body: { text: "guides/cli" },
      },
    ],
  },
} as const) satisfies {
  readonly instructions: {
    readonly version: string;
    readonly entries: readonly InstructionDefinition[];
  };
};
