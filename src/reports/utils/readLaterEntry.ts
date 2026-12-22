import type { LaterEntry, ReportText } from "#entries";

/**
 * The text to print for `entry`, of a kind this copy of the library does not
 * know: its own, or its kind when it breaks its contract by holding none.
 *
 * @pure
 */
export function readLaterEntry({
  kind,
  text = `The program reported a ${kind} entry, which this version of extendo cannot print`,
}: Pick<LaterEntry, "kind"> & Partial<LaterEntry>): ReportText {
  return text;
}
