import { get } from "@auaust/toolkit/object";

import tsconfig from "../../tsconfig.json" with { type: "json" };

export function getSourceEntry(specifier: string): string {
  const path = get(tsconfig.compilerOptions.paths, specifier)?.[0];

  if (path === undefined) {
    throw new TypeError(`No source entry provides ${specifier}`);
  }

  return new URL(`../../${path}`, import.meta.url).href;
}
