import { readdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join as joinPath } from "node:path";

import { isString } from "@auaust/toolkit";
import {
  filter,
  includes,
  join,
  map,
  some,
  toSorted,
} from "@auaust/toolkit/array";
import { get } from "@auaust/toolkit/object";
import { repeat, startsWith, trim } from "@auaust/toolkit/string";

interface BundledPackage {
  readonly name: string;
  readonly version: string;
  readonly directory: string;
}

const licenseFile = /^(?:licen[cs]e|copying)(?:[.-]|$)/iu;
const noticeFile = /^notice(?:[.-]|$)/iu;

/**
 * The package holding `path`, that of the nearest manifest naming one.
 *
 * @throws {Error} When no manifest above it names a package.
 */
function findPackage(path: string): BundledPackage {
  let directory = dirname(path);

  for (;;) {
    const names = readdirSync(directory);

    if (includes(names, "package.json")) {
      const manifest: unknown = JSON.parse(
        readFileSync(joinPath(directory, "package.json"), "utf-8"),
      );

      const name = get(manifest, "name");
      const version = get(manifest, "version");

      if (isString(name) && isString(version)) {
        return {
          name,
          version,
          directory,
        };
      }
    }

    const above = dirname(directory);

    if (above === directory) {
      throw new Error(`No package holds the bundled module ${path}`);
    }

    directory = above;
  }
}

function describePackage({ name, version, directory }: BundledPackage): string {
  const names = toSorted(readdirSync(directory));

  if (!some(names, (each) => licenseFile.test(each))) {
    throw new Error(
      `The bundled package ${name}@${version} has no license file`,
    );
  }

  const files = filter(names, (each) => {
    return licenseFile.test(each) || noticeFile.test(each);
  });

  const texts = map(files, (file) => {
    return trim(readFileSync(joinPath(directory, file), "utf-8"));
  });

  return join([`${name}@${version}`, ...texts], "\n\n");
}

/**
 * The notices of the packages holding the bundled `modules`, by name, leaving
 * out AUAUST's own.
 *
 * @throws {Error} When one has no license file.
 */
export function collectNotices(modules: Iterable<string>): string {
  const packages = new Map<string, BundledPackage>();

  for (const path of modules) {
    if (!isAbsolute(path)) {
      continue;
    }

    const found = findPackage(path);

    if (!startsWith(found.name, "@auaust/")) {
      packages.set(found.directory, found);
    }
  }

  const sorted = [...packages.values()].toSorted((a, b) => {
    return a.name.localeCompare(b.name, "en");
  });

  return `${join(
    [
      "This package bundles the following third-party packages.",
      ...map(sorted, describePackage),
    ],
    `\n\n${repeat("-", 80)}\n\n`,
  )}\n`;
}
