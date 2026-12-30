import type { TakeOverRequest } from "#declarations";

/**
 * A command arguments led to, as far as they resolved: its path, and the program's
 * root then each command of that path.
 */
export interface ReachedCommand extends Pick<
  TakeOverRequest,
  "path" | "commands"
> {}
