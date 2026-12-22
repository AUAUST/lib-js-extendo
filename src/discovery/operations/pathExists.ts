import { access } from "node:fs/promises";

/**
 * Whether a file or directory is reachable at `path`; `false` too when
 * access to it is denied.
 */
export async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);

    return true;
  } catch {
    return false;
  }
}
