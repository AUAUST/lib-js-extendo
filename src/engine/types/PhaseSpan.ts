/**
 * When a phase of a run started and how long it lasted, in milliseconds since
 * the process's start.
 */
export interface PhaseSpan {
  readonly start: number;
  readonly duration: number;
}
