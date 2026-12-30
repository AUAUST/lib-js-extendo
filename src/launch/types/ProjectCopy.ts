/**
 * The copy of the library a project resolves.
 */
export interface ProjectCopy {
  /**
   * The module address it resolves from.
   */
  readonly base: URL;
  /**
   * Its package manifest.
   */
  readonly file: string;
}
