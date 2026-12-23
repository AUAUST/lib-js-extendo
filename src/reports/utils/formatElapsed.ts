import { floor } from "@auaust/toolkit/math";

import { formatDuration } from "#entries";

/**
 * `milliseconds` as the whole seconds, then minutes and seconds, they last.
 *
 * @pure
 */
export function formatElapsed(milliseconds: number): string {
  const seconds = floor(milliseconds / 1000);

  return seconds < 60 ? `${seconds}s` : formatDuration(seconds * 1000);
}
