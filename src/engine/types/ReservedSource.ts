import type { CommandSource } from "#declarations";
import type { reservedKey } from "#engine/constants";

/**
 * The commands of an extension, whose names go before those of every other
 * subcommand of the group, listed after them.
 */
export interface ReservedSource extends CommandSource {
  readonly [reservedKey]: true;
}
