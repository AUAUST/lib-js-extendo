import type { ForwardingCommandDeclaration } from "#declarations/types/ForwardingCommandDeclaration.ts";
import type { ParsingCommandDeclaration } from "#declarations/types/ParsingCommandDeclaration.ts";

/**
 * A command or group the engine routes to, parsing its arguments or
 * forwarding them raw.
 */
export type CommandDeclaration =
  | ParsingCommandDeclaration
  | ForwardingCommandDeclaration;
