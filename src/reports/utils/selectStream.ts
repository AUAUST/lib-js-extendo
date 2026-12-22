import type { ReportKind } from "#reports/types";

/**
 * The process stream a printer writes reports of `kind` to: `stdout` for results
 * and completion lines, `stderr` for the rest.
 *
 * @pure
 */
export function selectStream(kind: ReportKind): "stdout" | "stderr" {
  return kind === "log" || kind === "complete" ? "stdout" : "stderr";
}
