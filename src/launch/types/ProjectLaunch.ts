import type { ReachedCommand } from "#engine";

/**
 * The project a program serves, whose copy of the library runs the program unless
 * it is missing or older than the program's own.
 */
export interface ProjectLaunch {
  /**
   * The directory the project's copy resolves from.
   */
  readonly directory: string;
  /**
   * Whether a run leading to `reached` runs on the project's copy; absent, every
   * run does, without resolving first.
   */
  runs?(reached: ReachedCommand): boolean;
}
