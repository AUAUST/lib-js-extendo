import type { RunResolution } from "#core/types";
import type { ScenarioPrinters } from "#scenarios";

/**
 * The printers the command `resolution` resolved to binds.
 *
 * @pure
 */
export function readPrinters(
  resolution: RunResolution,
): ScenarioPrinters | undefined {
  return resolution.kind === "invocation" &&
    resolution.declaration.kind === "parsing"
    ? resolution.declaration.printers
    : undefined;
}
