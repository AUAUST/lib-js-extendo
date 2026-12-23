import type { parseArgs } from "node:util";

/**
 * A token of a command's arguments: an option, a positional or the terminator.
 */
export type ParseToken = NonNullable<
  ReturnType<typeof parseArgs>["tokens"]
>[number];
