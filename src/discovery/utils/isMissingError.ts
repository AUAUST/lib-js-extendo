import { isError } from "@auaust/toolkit/error";
import { get } from "@auaust/toolkit/object";

/**
 * Whether `error` reports a missing path, `ENOENT`, or a parent that is no
 * directory, `ENOTDIR`.
 */
export function isMissingError(error: unknown): boolean {
  const code = isError(error) ? get(error, "code") : undefined;

  return code === "ENOENT" || code === "ENOTDIR";
}
