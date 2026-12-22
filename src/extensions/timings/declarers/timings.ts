import { extension, option } from "#declarations";

/**
 * The extension printing how long a run's phases took, on `--timings` and
 * at debug verbosity.
 */
export const timings = extension({
  name: "timings",
  options: option({
    name: "timings",
    type: "boolean",
    description: "print how long the run's phases took, at any verbosity but --silent",
  }),
  wrap: {
    options: ["timings"],
    verbosity: "debug",
    async engine({ phases, print }) {
      const {
        timingsEntry,
      } = await import("#extensions/timings/utils/timingsEntry.ts");

      print(timingsEntry(phases), "debug");
    },
  },
});
