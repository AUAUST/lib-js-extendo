import type { ReportContent } from "#entries/types/ReportContent.ts";

/**
 * A command's result as the `value` a machine reads, with the `entries` an agent,
 * and a person unless `person` is given, reads it through.
 */
export interface DataEntry {
  readonly kind: "data";
  readonly value: unknown;
  readonly entries: readonly ReportContent[];
  /**
   * The entries a person reads instead of `entries`.
   */
  readonly person?: readonly ReportContent[];
}
