import { join } from "@auaust/toolkit/array";

import { isChainable } from "#extensions/chain/utils/isChainable.ts";
import { splitInvocations } from "#extensions/chain/utils/splitInvocations.ts";
import type { SplitEngine } from "#declarations";

/**
 * Splits a run on `--next`, refusing what takes over a run and the commands
 * stating they never chain.
 */
export const chainEngine: SplitEngine = {
  split: splitInvocations,
  refuse(resolution) {
    if (resolution.kind === "takeOver") {
      return `${resolution.extension.name} cannot be chained`;
    }

    const names = resolution.commands.map(({ name }) => name);

    return resolution.commands.every(isChainable)
      ? undefined
      : `command '${join(names, " ")}' cannot be chained`;
  },
};
