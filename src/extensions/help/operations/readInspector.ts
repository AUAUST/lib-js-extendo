import { getRunContext, type ProgramInspector } from "#declarations";

/**
 * The inspector of the running program.
 *
 * @throws {Error} Before the run's arguments resolve.
 */
export function readInspector(): ProgramInspector {
  const { program } = getRunContext().run;

  if (program === undefined) {
    throw new Error("Help reads the program before its arguments resolve");
  }

  return program;
}
