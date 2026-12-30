import { readdir } from "node:fs/promises";
import { join } from "node:path";

import { isArray, isString } from "@auaust/toolkit";
import { filter, flat, toSorted } from "@auaust/toolkit/array";
import { awaitAll } from "@auaust/toolkit/async";
import { hasErrorCode } from "@auaust/toolkit/error";
import { entries } from "@auaust/toolkit/object";

import { pathExists } from "#discovery/operations/pathExists.ts";
import type {
  Directories,
  Directory,
  File,
  ListedProgram,
} from "#discovery/types";

/**
 * @throws {TypeError} When `directories` is no list of paths, or `entry` no path.
 */
function checkSelection(directories: unknown, entry: unknown): void {
  const { inspect } = process.getBuiltinModule("node:util");

  if (!isArray(directories) || !directories.every(isString)) {
    throw new TypeError(
      `\`directories\` takes a list of paths, not ${inspect(directories)}`,
    );
  }

  if (!isString(entry)) {
    throw new TypeError(`\`entry\` takes a file name, not ${inspect(entry)}`);
  }
}

async function listNames(directory: Directory): Promise<readonly string[]> {
  try {
    const names = await readdir(directory);

    return toSorted(names);
  } catch (error) {
    if (hasErrorCode(error, "ENOENT", "ENOTDIR")) {
      return [];
    }

    throw error;
  }
}

async function findProgram(
  directory: Directory,
  name: string,
  { entry, executable }: { entry: File; executable: File | undefined },
): Promise<ListedProgram | undefined> {
  for (const [kind, module] of entries({ entry, executable })) {
    const file = module && join(directory, name, module);

    if (file !== undefined && (await pathExists(file))) {
      return {
        name,
        file,
        kind,
      };
    }
  }
}

/**
 * Lists the programs of `directories` without loading them: one per subdirectory
 * holding `entry`, or otherwise `executable`, named after the subdirectory,
 * in the order of `directories` then by name. Two subdirectories sharing a
 * name both stay listed.
 *
 * @throws {TypeError} When `directories` is no list of paths, or `entry` no path.
 */
export async function listPrograms({
  directories,
  entry,
  executable,
  name,
}: {
  /**
   * Relative to the working directory; a missing one holds no program.
   */
  directories: Directories;
  /**
   * The file name of a subdirectory's module default-exporting a program.
   */
  entry: File;
  /**
   * The file name of the module a subdirectory lacking `entry` runs in a Node
   * process of its own.
   */
  executable?: File | undefined;
  /**
   * The only name to list, looking into no other subdirectory; every
   * one by default.
   */
  name?: string;
}): Promise<readonly ListedProgram[]> {
  checkSelection(directories, entry);

  const listed = await awaitAll(
    directories.map(async (directory) => {
      const listedNames = await listNames(directory);

      const names = name === undefined
        ? listedNames
        : filter(listedNames, (each) => each === name);

      return awaitAll(
        names.map((each) => {
          return findProgram(directory, each, { entry, executable });
        }),
      );
    }),
  );

  return flat(listed).filter((program) => {
    return program !== undefined;
  });
}
