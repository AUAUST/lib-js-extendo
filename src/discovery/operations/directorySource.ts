import { pathToFileURL } from "node:url";

import { isFunction, noop } from "@auaust/toolkit";
import { toPromise } from "@auaust/toolkit/async";
import { defined, get } from "@auaust/toolkit/object";
import type { MaybePromise } from "@auaust/toolkit/types";

import {
  commandMount,
  commandSource,
  defer,
  forwardingCommand,
  getRunContext,
  type Annotation,
  type CommandDeclaration,
  type CommandMount,
  type CommandSource,
  type ProgramDeclaration,
} from "#declarations";
import { listPrograms } from "#discovery/operations/listPrograms.ts";
import type { Directories, File, ListedProgram } from "#discovery/types";

function isProgram(value: unknown): value is ProgramDeclaration {
  return get(value, "kind") === "program";
}

/**
 * The root of the program `file` default-exports.
 *
 * @throws {TypeError} When its default export is no program.
 */
async function loadProgramRoot(file: File): Promise<CommandDeclaration> {
  const loaded: unknown = await import(pathToFileURL(file).href);

  const declared = get(loaded, "default");

  if (!isProgram(declared)) {
    throw new TypeError(`${file} default-exports no program`);
  }

  return declared.root;
}

function forwardExecutable(name: string, file: File): CommandDeclaration {
  return forwardingCommand({
    name,
    async action() {
      const {
        runNodeFile,
      } = await import("#discovery/operations/runNodeFile.ts");

      return async (args: readonly string[]) => {
        const running = runNodeFile(file, args, {
          signal: getRunContext().signal,
        });

        defer(() => running.then(noop, noop));

        process.exitCode = await running;
      };
    },
  });
}

function mountProgram(
  { name, file, kind }: ListedProgram,
  annotations: readonly Annotation[],
): CommandMount {
  return commandMount({
    name,
    origin: file,
    annotations,
    load() {
      return kind === "entry"
        ? loadProgramRoot(file)
        : toPromise(forwardExecutable(name, file));
    },
  });
}

/**
 * Declares a loader of one command per program `listPrograms` finds in
 * `directories`; two programs sharing a name, or one no argument can match, fail
 * as a configuration error where the whole group loads.
 *
 * @confined
 */
export function directorySource({
  directories,
  entry,
  executable,
  shadowable = false,
  annotations = [],
  label,
}: {
  /**
   * Relative to the working directory, read once routing reaches the source; a
   * missing one holds no command.
   */
  directories: Directories | (() => MaybePromise<Directories>);
  /**
   * The subdirectory's module default-exporting a program, whose root mounts
   * into the current run, loaded only once routing needs it.
   */
  entry: File;
  /**
   * The module a subdirectory lacking `entry` runs in a Node process of its own,
   * receiving the arguments after its name, its exit code the run's.
   */
  executable?: File | undefined;
  /**
   * Whether its names that an earlier subcommand or source provides yield,
   * instead of failing as a configuration error.
   */
  shadowable?: boolean;
  /**
   * What its commands state for extensions, over what each declares.
   */
  annotations?: readonly Annotation[];
  /**
   * Names the source in errors, as in `the <label> loader`.
   */
  label?: string;
}): CommandSource {
  /** @effectful */
  async function readSelection() {
    return {
      directories: isFunction(directories) ? await directories() : directories,
      entry,
      executable,
    };
  }

  return commandSource({
    /** @effectful */
    async commands() {
      const programs = await listPrograms(await readSelection());

      return programs.map((listed) => {
        return mountProgram(listed, annotations);
      });
    },
    /** @effectful */
    async find(name) {
      const [found] = await listPrograms({ ...(await readSelection()), name });

      return found === undefined ? undefined : mountProgram(found, annotations);
    },
    shadowable,
    ...defined({ label }),
  });
}
