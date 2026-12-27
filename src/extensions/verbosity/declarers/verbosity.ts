import { filter } from "@auaust/toolkit/array";
import { entries, keys } from "@auaust/toolkit/object";

import { extension, option } from "#declarations";
import type { Verbosity } from "#reports";

const flags = {
  silent: "print nothing; the exit code carries the outcome",
  quiet: "print only errors, warnings and the completion line",
  verbose: "also print details and each step of the progress",
  debug: "also print debugging details, stack traces included",
} as const satisfies Partial<Record<Verbosity, string>>;

/**
 * The extension setting a run's verbosity on `--silent`, `--quiet`, `--verbose`
 * and `--debug`, each conflicting with the others.
 */
export const verbosity = extension({
  name: "verbosity",
  options: entries(flags).map(([name, description]) => {
    return option({
      name,
      type: "boolean",
      description,
      conflicts: filter(keys(flags), (other) => other !== name),
    });
  }),
  set: {
    options: keys(flags),
    debugOption: "debug",
    /** @confined */
    engine({ values, setVerbosity }) {
      for (const name of keys(flags)) {
        if (values[name] === true) {
          setVerbosity(name);
        }
      }
    },
  },
});
