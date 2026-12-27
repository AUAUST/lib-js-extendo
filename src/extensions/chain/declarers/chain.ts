import { extension, option } from "#declarations";
import { invocationSeparator } from "#extensions/chain/constants";
import { isChainable } from "#extensions/chain/utils/isChainable.ts";

/**
 * The extension running several invocations in one process, `--next` separating
 * them, but in the arguments of a forwarding command, which receives it as given.
 */
export const chain = extension({
  name: "chain",
  options: option({
    name: "next",
    type: "boolean",
    multiple: true,
    description: `chain another invocation as ${invocationSeparator} <command path> [arguments] [options], run in order in one process; each takes only its own options, while run options apply to all; the first failure stops the rest, earlier ones keeping their effects; write --<option>=${invocationSeparator} for the text ${invocationSeparator}`,
  }),
  split: {
    option: "next",
    async engine() {
      const {
        chainEngine,
      } = await import("#extensions/chain/adapters/chainEngine.ts");

      return chainEngine;
    },
  },
  remark(command) {
    const chainable = isChainable(command);

    return {
      data: { chainable },
      ...(!chainable && {
        text: command.kind === "forwarding"
          ? `never chains, receiving ${invocationSeparator} as given`
          : "never chains, nor does any command below it",
      }),
    };
  },
});
