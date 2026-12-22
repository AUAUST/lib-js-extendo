import type { ForwardingCommandDeclaration } from "#core/types/ForwardingCommandDeclaration.ts";
import type { ParsingCommandDeclaration } from "#core/types/ParsingCommandDeclaration.ts";

/**
 * A command or group the core routes to, parsing its arguments or
 * forwarding them raw.
 */
export type CommandDeclaration =
  | ParsingCommandDeclaration
  | ForwardingCommandDeclaration;
