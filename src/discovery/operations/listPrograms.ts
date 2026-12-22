import { readdir } from "node:fs/promises";
import { join } from "node:path";

import { pathExists } from "#discovery/operations/pathExists.ts";
import { isMissingError } from "#discovery/utils/isMissingError.ts";
import type {
  Directories,
  Directory,
  File,
  ListedProgram,
} from "#discovery/types";

async function listNames(directory: Directory): Promise<readonly string[]> {
  try {
    const names = await readdir(directory);

    return names.toSorted();
  } catch (error) {
    if (isMissingError(error)) {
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
  const entryFile = join(directory, name, entry);

  if (await pathExists(entryFile)) {
    return {
      name,
      file: entryFile,
      kind: "entry",
    };
  }

  if (executable === undefined) {
    return;
  }

  const executableFile = join(directory, name, executable);

  if (await pathExists(executableFile)) {
    return {
      name,
      file: executableFile,
      kind: "executable",
    };
  }
}

/**
 * Lists the programs of `directories` without loading them: one per subdirectory
 * holding `entry`, or otherwise `executable`, named after the subdirectory,
 * in the order of `directories` then by name. Two subdirectories sharing a
 * name both stay listed.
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
  const listed = await Promise.all(
    directories.map(async (directory) => {
      const listedNames = await listNames(directory);

      const names = name === undefined
        ? listedNames
        : listedNames.filter((each) => each === name);

      return Promise.all(
        names.map((each) => {
          return findProgram(directory, each, { entry, executable });
        }),
      );
    }),
  );

  return listed.flat().filter((program) => {
    return program !== undefined;
  });
}
