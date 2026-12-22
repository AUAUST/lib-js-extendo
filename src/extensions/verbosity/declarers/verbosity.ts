import { entries, keys } from "@auaust/toolkit/object";

import { extension, option } from "#declarations";
import type { Verbosity } from "#reports";

const flags = {
  silent: {
    verbosity: "silent",
    description: "print nothing; the exit code carries the outcome",
  },
  quiet: {
    verbosity: "important",
    description: "print only errors, warnings and the completion line",
  },
  verbose: {
    verbosity: "info",
    description: "also print progress and details",
  },
  debug: {
    verbosity: "debug",
    description: "also print debugging details, stack traces included",
  },
} as const satisfies Record<string, { verbosity: Verbosity; description: string }>;

/**
 * The extension setting a run's verbosity on `--silent`, `--quiet`, `--verbose`
 * and `--debug`, each conflicting with the others.
 */
export const verbosity = extension({
  name: "verbosity",
  options: entries(flags).map(([name, { description }]) => {
    return option({
      name,
      type: "boolean",
      description,
      conflicts: keys(flags).filter((other) => other !== name),
    });
  }),
  set: {
    options: keys(flags),
    debugOption: "debug",
    /** @confined */
    engine({ values, setVerbosity }) {
      for (const [name, { verbosity: level }] of entries(flags)) {
        if (values[name] === true) {
          setVerbosity(level);
        }
      }
    },
  },
});
