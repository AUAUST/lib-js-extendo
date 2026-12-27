import type { DeclarerCall } from "#eslint/types";

/**
 * A call declaring a command, an option or an argument.
 */
export interface DeclarationCall extends DeclarerCall {
  readonly declared: "argument" | "command" | "option";
}
