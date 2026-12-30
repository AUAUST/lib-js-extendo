import { basename, join } from "node:path";

import { isString } from "@auaust/toolkit";
import { equals, map } from "@auaust/toolkit/array";
import { get } from "@auaust/toolkit/object";
import { split } from "@auaust/toolkit/string";

import { splitWords } from "#extensions/navigator/utils/splitWords.ts";

const runners: Readonly<
  Partial<Record<string, (script: string) => readonly string[]>>
> = {
  pnpm: (script) => ["pnpm", "run", script],
  yarn: (script) => ["yarn", "run", script],
  bun: (script) => ["bun", "run", script],
  npm: (script) => ["npm", "run", script, "--"],
};

function readStem(file: string): string {
  return basename(file).replace(/\.[^.]+$/u, "");
}

/**
 * The words of the package script `name`, `undefined` when its manifest
 * tells none.
 */
function readScript(name: string): readonly string[] | undefined {
  const {
    npm_package_json: given,
    PNPM_SCRIPT_SRC_DIR: directory,
  } = process.env;

  const manifest = (
    given ??
    (directory === undefined ? undefined : join(directory, "package.json"))
  );

  if (manifest === undefined) {
    return;
  }

  const { readFileSync } = process.getBuiltinModule("node:fs");

  try {
    const read: unknown = JSON.parse(readFileSync(manifest, "utf-8"));
    const script = get(get(read, "scripts"), name);

    return isString(script) ? splitWords(script) : undefined;
  } catch {
    return;
  }
}

/**
 * What a person types before the arguments `args` to run `program` where they
 * started this run, and those `args` it already holds: the package script or the
 * package manager that ran it when one did, else the program's name.
 */
export function readTypedLead(
  program: string,
  args: readonly string[],
): { readonly words: readonly string[]; readonly held: number } {
  const {
    npm_lifecycle_event: script,
    npm_config_user_agent: agent = "",
    npm_command: command,
  } = process.env;

  const [manager = ""] = split(agent, "/");

  if (script !== undefined) {
    const words = readScript(script) ?? [];
    const position = map(words, readStem).lastIndexOf(program);
    const fixed = words.slice(position + 1);
    const lead = runners[manager]?.(script);

    if (
      lead !== undefined &&
      position !== -1 &&
      equals(fixed, args.slice(0, fixed.length))
    ) {
      return { words: lead, held: fixed.length };
    }
  } else if (
    manager === "pnpm" &&
    command !== undefined &&
    readStem(process.argv[1] ?? "") === program
  ) {
    return { words: ["pnpm", "exec", program], held: 0 };
  }

  return { words: [program], held: 0 };
}
