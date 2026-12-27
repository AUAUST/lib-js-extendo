import { isString, startsWith } from "@auaust/toolkit/string";

import manifest from "#package.json" with { type: "json" };

/**
 * Tells whether `source` is extendo's package name or one of its entries.
 *
 * @pure
 */
export function isExtendoSource(source: unknown): boolean {
  return (
    source === manifest.name ||
    (isString(source) && startsWith(source, `${manifest.name}/`))
  );
}
