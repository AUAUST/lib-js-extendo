import { styleText } from "node:util";
import type { WriteStream } from "node:tty";

import { equals, join, map } from "@auaust/toolkit/array";

import { readTypedLead } from "#extensions/navigator/operations/readTypedLead.ts";
import { markChanges } from "#extensions/navigator/utils/markChanges.ts";
import { quoteArgument } from "#extensions/navigator/utils/quoteArgument.ts";
import type { RedirectRequest } from "#declarations";
import type { CommandLine } from "#extensions/navigator/apis";

/**
 * Creates the line running `program` from where a person started it on `request`,
 * styled as `output` allows.
 */
export function createCommandLine(
  program: string,
  { args: typed, options }: Pick<RedirectRequest, "args" | "options">,
  output: WriteStream,
): CommandLine {
  const { words, held } = readTypedLead(program, typed);

  function listWords(rest: readonly string[]): readonly string[] {
    const args = [...options, ...rest];

    const line = equals(args.slice(0, held), typed.slice(0, held))
      ? [...words, ...args.slice(held)]
      : [program, ...args];

    return map(line, quoteArgument);
  }

  function style(format: Parameters<typeof styleText>[0]) {
    return (word: string) => styleText(format, word, { stream: output });
  }

  function describe(args: readonly string[]): string {
    return join(listWords(args), " ");
  }

  return {
    describe,
    compare(built, next) {
      const removed = style(["dim", "strikethrough"]);

      if (removed("-") === "-") {
        return describe(next);
      }

      return markChanges(listWords(built), listWords(next), {
        kept: style("dim"),
        added: style(["bold", "cyan"]),
        removed,
      });
    },
  };
}
