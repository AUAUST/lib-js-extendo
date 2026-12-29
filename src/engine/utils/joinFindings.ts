import { flatMap } from "@auaust/toolkit/array";

import type { ProgramCheck } from "#engine/types";

/**
 * What checking some of a program's declarations finds, its mistakes included.
 */
export interface Findings extends ProgramCheck {
  readonly mistakes: readonly Error[];
}

/**
 * The findings of each of `findings`, in order.
 *
 * @pure
 */
export function joinFindings(findings: readonly Findings[]): Findings {
  return {
    mistakes: flatMap(findings, ({ mistakes }) => mistakes),
    unavailable: flatMap(findings, ({ unavailable }) => unavailable),
  };
}
