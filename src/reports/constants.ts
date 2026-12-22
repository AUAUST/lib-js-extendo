import type { Reporter } from "#reports/ports";
import type { ReportLevel } from "#reports/types";

export const verbosityLevels = [
  "silent",
  "important",
  "default",
  "info",
  "debug",
] as const;

export const reportLevels = {
  error: "important",
  warn: "important",
  complete: "important",
  log: "default",
  info: "info",
  debug: "debug",
} as const satisfies Record<keyof Reporter, ReportLevel>;
