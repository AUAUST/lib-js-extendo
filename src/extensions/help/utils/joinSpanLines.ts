import type { ReportSpan } from "#entries";

/**
 * The spans of `lines` in one text, a line break between each two.
 *
 * @pure
 */
export function joinSpanLines(
  lines: readonly (readonly ReportSpan[])[],
): ReportSpan[] {
  return lines.flatMap((line, index) => {
    return index === 0 ? line : ["\n", ...line];
  });
}
