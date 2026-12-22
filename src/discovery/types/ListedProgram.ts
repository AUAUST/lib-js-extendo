import type { File } from "#discovery/types";

/**
 * A program a directory holds, found without loading it: a subdirectory named
 * after it holding its entry or executable file.
 */
export interface ListedProgram {
  readonly name: string;
  readonly file: File;
  /**
   * `entry`, a module default-exporting a program, or `executable`, one that
   * runs in a Node process of its own.
   */
  readonly kind: "entry" | "executable";
}
