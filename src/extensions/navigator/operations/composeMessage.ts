import type { WriteStream } from "node:tty";

import { wrapTextWithPrefix, type State } from "@clack/core";
import { symbolBar } from "@clack/prompts";

/**
 * The message of a prompt in `state`: its question, then the command line, each
 * line within the columns of `output`, so the prompt library redraws them all.
 */
export function composeMessage(
  question: string,
  line: string,
  state: State,
  output: WriteStream,
): string {
  const bar = symbolBar(state === "validating" ? "active" : state);

  return wrapTextWithPrefix(output, `${question}\n${line}`, `${bar}  `, "");
}
