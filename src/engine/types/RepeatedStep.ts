import type { CommandEntry } from "#declarations";

/**
 * An entry providing a name another of its group does, neither yielding.
 */
export interface RepeatedStep {
  readonly entry: CommandEntry;
  readonly error: TypeError;
}
