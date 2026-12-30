import { some } from "@auaust/toolkit/array";

import { runOffered, runProgram, type ProgramRunSettings } from "#defaults";
import { findProjectCopy } from "#launch/operations/findProjectCopy.ts";
import { loadProjectRunner } from "#launch/operations/loadProjectRunner.ts";
import type { ProgramDeclaration } from "#declarations";
import type { ProjectCopy, ProjectLaunch } from "#launch/types";

/**
 * Runs `program` on `copy` without resolving anything on this copy first, but to
 * report why `copy` cannot run it.
 */
async function runDirectly(
  program: ProgramDeclaration,
  settings: ProgramRunSettings,
  copy: ProjectCopy,
): Promise<void> {
  let run: typeof runProgram;

  try {
    run = (await loadProjectRunner(copy)) ?? runProgram;
  } catch (error) {
    return runOffered(program, {
      ...settings,
      handOver() {
        return Promise.reject(error);
      },
    });
  }

  await run(program, settings);
}

/**
 * Runs `program` on the copy of the library `project` resolves when that copy
 * runs it, otherwise on this one.
 */
export async function runOnProject(
  program: ProgramDeclaration,
  settings: ProgramRunSettings,
  { directory, runs }: ProjectLaunch,
): Promise<void> {
  const copy = findProjectCopy(directory);

  if (copy === undefined) {
    return runProgram(program, settings);
  }

  if (runs === undefined) {
    return runDirectly(program, settings, copy);
  }

  const { argv = process.argv } = settings;

  await runOffered(program, {
    ...settings,
    async handOver({ args, reached }) {
      if (!some(reached, (command) => runs(command))) {
        return;
      }

      const run = await loadProjectRunner(copy);

      return (
        run &&
        (() => {
          return run(program, {
            ...settings,
            argv: [...argv.slice(0, 2), ...args],
          });
        })
      );
    },
  });
}
