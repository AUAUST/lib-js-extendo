import { get } from "@auaust/toolkit/object";

import { reservedKey } from "#engine/constants";
import type { ReservedSource } from "#engine/types";

/**
 * Whether `value` is the source of an extension's commands.
 *
 * @pure
 */
export function isReservedSource(value: unknown): value is ReservedSource {
  return get(value, reservedKey) === true;
}
