import { floor, round } from "@auaust/toolkit/math";
import { padStart } from "@auaust/toolkit/string";

/**
 * `milliseconds` as a short duration: whole milliseconds below a second, seconds
 * with two decimals below a minute, then minutes and whole seconds.
 *
 * @pure
 */
export function formatDuration(milliseconds: number): string {
  const rounded = round(milliseconds);

  if (rounded < 1000) {
    return `${rounded}ms`;
  }

  const precise = (milliseconds / 1000).toFixed(2);

  if (Number(precise) < 60) {
    return `${precise}s`;
  }

  const seconds = round(milliseconds / 1000);

  return `${floor(seconds / 60)}m${padStart(String(seconds % 60), 2, "0")}s`;
}
