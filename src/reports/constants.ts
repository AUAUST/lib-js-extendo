import type { Reporter } from "#reports/ports";
import type { ReportLevel } from "#reports/types";

/**
 * What each level of an entry is indented by.
 */
export const indent = "  ";

/**
 * What separates the parts of a node's field.
 */
export const fieldGap = "  ";

export const verbosityLevels = [
  "silent",
  "quiet",
  "default",
  "verbose",
  "debug",
] as const;

export const reportLevels = {
  error: "quiet",
  warn: "quiet",
  complete: "quiet",
  log: "default",
  info: "verbose",
  progress: "verbose",
  debug: "debug",
} as const satisfies Record<keyof Reporter, ReportLevel>;
