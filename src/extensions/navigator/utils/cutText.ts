import { trim, trimEnd } from "@auaust/toolkit/string";

import { measureColumns } from "#reports";

/**
 * `text` on one line of at most `columns` terminal columns, ending with an
 * ellipsis when cut.
 *
 * @pure
 */
export function cutText(text: string, columns: number): string {
  const line = trim(text.replaceAll(/\s+/gu, " "));

  if (measureColumns(line) <= columns) {
    return line;
  }

  let cut = "";

  for (const { segment } of new Intl.Segmenter().segment(line)) {
    if (measureColumns(cut + segment) >= columns) {
      break;
    }

    cut += segment;
  }

  return `${trimEnd(cut)}…`;
}
