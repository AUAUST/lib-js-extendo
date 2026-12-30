import type { TakeOverRequest } from "#declarations";

/**
 * A command or group of the program, with those leading to it.
 */
export type Place = Pick<TakeOverRequest, "path" | "commands">;
