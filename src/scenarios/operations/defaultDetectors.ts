import type { ScenarioDetector } from "#scenarios/types";

/**
 * The default detectors: `agent` for an agent std-env detects, CI or a stdout
 * without a TTY, since a pipe or log reader gains nothing from color or spacing,
 * otherwise `human`. std-env loads only for a terminal.
 */
export const defaultDetectors: readonly ScenarioDetector[] = [
  async () => {
    if (!process.stdout.isTTY) {
      return "agent";
    }

    const { detectAgent, isCI } = await import("std-env");

    return detectAgent().name !== undefined || isCI ? "agent" : undefined;
  },
  () => "human",
];
