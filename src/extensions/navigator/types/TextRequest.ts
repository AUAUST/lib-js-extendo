import type { Refuse } from "#extensions/navigator/types/Refuse.ts";

/**
 * How a text is asked for, `given` filled in.
 */
export interface TextRequest {
  readonly message: string;
  readonly given: string;
  /**
   * The command line once `typed` is given, or left as it is without it.
   */
  readLine(typed: string | undefined): string;
  readonly refuse: Refuse<string>;
}
