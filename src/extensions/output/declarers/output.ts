import { isString } from "@auaust/toolkit";

import { extension, option } from "#declarations";

/**
 * The extension choosing the scenario a run prints for on `--output`, among
 * those its output prints for.
 */
export const output = extension({
  name: "output",
  options({ scenarios }) {
    return option({
      name: "output",
      type: "string",
      description: "print for the output scenario <scenario> instead of the detected one",
      placeholder: "scenario",
      choices: scenarios,
    });
  },
  set: {
    options: ["output"],
    /** @confined */
    engine({ values, setScenario }) {
      if (isString(values.output)) {
        setScenario(values.output);
      }
    },
  },
});
