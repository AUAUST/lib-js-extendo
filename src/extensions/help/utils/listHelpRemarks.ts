import { assemble } from "@auaust/toolkit/array";

import type { HelpListing } from "#extensions/help/types";

/**
 * What help remarks of a listed command: how a forwarding one reads its arguments,
 * then what the run's extensions state.
 *
 * @pure
 */
export function listHelpRemarks({
  kind,
  remarks,
}: Pick<HelpListing, "kind" | "remarks">): string[] {
  return assemble(
    kind === "forwarding" && [
      "passes every argument after its name as given, --help included; takes no run options",
    ],
    remarks,
  );
}
