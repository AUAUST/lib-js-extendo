import { createRequire } from "node:module";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

import { get } from "@auaust/toolkit/object";

import { protocolVersion, usageErrorKey } from "#declarations/constants";
import { isOlderVersion } from "#launch/utils/isOlderVersion.ts";
import type { CommandUsageError } from "#declarations";
import type { runProgram } from "#defaults";
import type { ProjectCopy } from "#launch/types";

import manifest from "#package.json" with { type: "json" };

/**
 * What a copy exports whatever its protocol version, and what one of this copy's
 * protocol version and no older does.
 */
interface CopyExports {
  readonly CommandUsageError: typeof CommandUsageError;
  readonly runProgram: typeof runProgram;
}

/**
 * Loads what runs a program on `copy`, or `undefined` when it is older than this
 * one, which then runs programs in its place.
 *
 * @throws {Error} When `copy` does not load, or has another protocol version.
 */
export async function loadProjectRunner({
  base,
  file,
}: ProjectCopy): Promise<typeof runProgram | undefined> {
  const require = createRequire(base);
  const { version } = require(file) as { version: string };

  const label = `${manifest.name} ${version}, which the project resolves in ${dirname(file)},`;

  let copy: CopyExports;

  try {
    const entry = require.resolve(manifest.name);

    copy = (await import(pathToFileURL(entry).href)) as CopyExports;
  } catch (cause) {
    throw new Error(`${label} does not load`, { cause });
  }

  const protocol = get(new copy.CommandUsageError(""), usageErrorKey);

  if (protocol !== protocolVersion) {
    throw new Error(
      `${label} has protocol version ${String(protocol)}, but the program runs on ${manifest.name} ${manifest.version}, of protocol version ${protocolVersion}: align the versions of ${manifest.name} the project and the program resolve`,
    );
  }

  return isOlderVersion(version, manifest.version)
    ? undefined
    : copy.runProgram;
}
