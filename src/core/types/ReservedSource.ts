import type { reservedKey } from "#core/constants";
import type { CommandSource } from "#core/types/CommandSource.ts";

/**
 * The commands of an extension, whose names go before those of every other
 * subcommand of the group, listed after them.
 */
export interface ReservedSource extends CommandSource {
  readonly [reservedKey]: true;
}
