/**
 * How far the work a progress reports on is, in units.
 */
export interface ProgressCount {
  /**
   * The units settled, whatever their outcome.
   */
  readonly settled?: number;
  readonly total?: number;
}
