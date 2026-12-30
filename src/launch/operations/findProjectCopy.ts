import { findPackageJSON } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { get } from "@auaust/toolkit/object";

import type { ProjectCopy } from "#launch/types";

import manifest from "#package.json" with { type: "json" };

function findManifest(base: URL): string | undefined {
  try {
    return findPackageJSON(manifest.name, base);
  } catch (error) {
    if (get(error, "code") === "ERR_MODULE_NOT_FOUND") {
      return;
    }

    throw error;
  }
}

/**
 * The copy of the library `directory` resolves, or `undefined` when it resolves
 * none or this very one.
 */
export function findProjectCopy(directory: string): ProjectCopy | undefined {
  const base = pathToFileURL(join(directory, "package.json"));
  const file = findManifest(base);

  if (file === undefined || file === findPackageJSON(import.meta.url)) {
    return;
  }

  return { base, file };
}
