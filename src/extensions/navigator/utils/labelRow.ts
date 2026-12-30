import { padEnd } from "@auaust/toolkit/string";

import { cutText } from "#extensions/navigator/utils/cutText.ts";
import { measureColumns } from "#reports";

/**
 * A row's label within `columns`: `name`, padded to `width`, then what fits
 * of `description`.
 *
 * @pure
 */
export function labelRow(
  name: string,
  description: string,
  { columns, width = 0 }: { readonly columns: number; readonly width?: number },
): string {
  if (description === "") {
    return cutText(name, columns);
  }

  const lead = `${padEnd(name, width)}  `;

  const left = columns - measureColumns(lead);

  return left < 8
    ? cutText(name, columns)
    : `${lead}${cutText(description, left)}`;
}
