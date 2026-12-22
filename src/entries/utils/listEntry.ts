import type { ListEntry, ReportText } from "#entries/types";

/**
 * A list reporting `items` one after another.
 *
 * @pure
 */
export function listEntry(items: readonly ReportText[]): ListEntry {
  return { kind: "list", items };
}
