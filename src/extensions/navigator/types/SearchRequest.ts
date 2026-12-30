import type { PromptRow } from "#extensions/navigator/types/PromptRow.ts";
import type { Refuse } from "#extensions/navigator/types/Refuse.ts";

/**
 * How a list typing narrows asks for one of its rows.
 */
export interface SearchRequest<Value extends object> {
  /**
   * Read each time the list draws.
   */
  readMessage(): string;
  /**
   * The command line once `highlighted` is picked, or left as it is without it.
   */
  readLine(highlighted: Value | undefined): string;
  /**
   * The rows to list for the text typed, `redraw` listing them anew. The first
   * stays highlighted until the person moves to another.
   */
  list(typed: string, redraw: () => void): readonly PromptRow<Value>[];
  refuse?: Refuse<Value>;
}
