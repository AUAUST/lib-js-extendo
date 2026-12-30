import type { Deferrals } from "#engine/apis/Deferrals.ts";
import type { RunOutput } from "#engine/apis/RunOutput.ts";
import type { RunWatch } from "#engine/apis/RunWatch.ts";
import type { Succession } from "#engine/apis/Succession.ts";

/**
 * What a run holds of its process until it ends: its output, the signals it
 * listens to, what it awaits and what watches it.
 */
export interface ProcessHold {
  readonly deferrals: Deferrals;
  readonly runOutput: RunOutput;
  readonly watch: RunWatch;
  readonly signal: AbortSignal;
  /**
   * Whether the run was aborted, by anything but a failure.
   */
  isAborted(): boolean;
  /**
   * Releases each part, even when one before it fails, then runs what `succession`
   * found unless the run failed or was aborted. A run handed over drops the
   * reports its output still holds.
   */
  end(run: {
    readonly succession: Succession;
    readonly failed: boolean;
  }): Promise<void>;
}
