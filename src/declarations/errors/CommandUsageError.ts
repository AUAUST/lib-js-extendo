import { protocolVersion, usageErrorKey } from "#declarations/constants";

/**
 * A run's misuse of a program's commands, which the engine prints alone, without
 * a stack, setting exit code 1.
 */
export class CommandUsageError extends Error {
  constructor(message: string) {
    super(message);

    this.name = "CommandUsageError";
  }

  /**
   * The protocol version by which every copy of the library recognises the error.
   */
  get [usageErrorKey](): number {
    return protocolVersion;
  }
}
