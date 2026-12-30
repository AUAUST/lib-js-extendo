import type {
  PromptRow,
  Refuse,
  SearchRequest,
} from "#extensions/navigator/types";

/**
 * Asks a person at a terminal, a question answering `undefined` once they step
 * back, and rejecting as `Asker` does.
 */
export interface Prompts {
  /**
   * The columns a row's label may take.
   */
  measureRow(): number;
  /**
   * Asks for a row of a list typing narrows.
   */
  search<Value extends object>(
    request: SearchRequest<Value>,
  ): Promise<Value | undefined>;
  /**
   * Asks for a row of a short list.
   */
  pick<Value extends object>(
    message: string,
    rows: readonly PromptRow<Value>[],
  ): Promise<Value | undefined>;
  /**
   * Asks for any number of `choices`, at least one when `required`.
   */
  pickSeveral(
    message: string,
    choices: readonly string[],
    settings: { given: readonly string[]; required: boolean },
  ): Promise<readonly string[] | undefined>;
  /**
   * Asks for a text, `given` filled in.
   */
  write(
    message: string,
    settings: { given: string; refuse: Refuse<string> },
  ): Promise<string | undefined>;
  /**
   * Awaits `task`, stating `message` while it lasts long enough to notice.
   */
  wait<Result>(message: string, task: Promise<Result>): Promise<Result>;
  /**
   * Prints `text` as it is.
   */
  show(text: string): void;
  warn(text: string): void;
}
