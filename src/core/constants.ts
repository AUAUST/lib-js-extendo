/**
 * The version of what copies of the library running in one process share: only
 * a change adding optional members keeps it.
 */
export const protocolVersion = 1;

/**
 * The global property holding the process's run contexts, the same in every
 * protocol version.
 */
export const runContextsKey = Symbol.for("@auaust/extendo/run-contexts");

/**
 * The property holding the protocol version of a usage error, the same in
 * every protocol version.
 */
export const usageErrorKey = Symbol.for("@auaust/extendo/usage-error");

/**
 * The property marking a source of an extension's commands, unique to this copy
 * so that nothing outside it claims their precedence.
 */
export const reservedKey = Symbol("reserved");

/**
 * The exit code of an aborted run: the one shells give a process SIGINT ended.
 */
export const interruptedExitCode = 130;

/**
 * The names a run measures its phases under in the performance timeline.
 */
export const runPhases = {
  startup: "startup",
  routing: "routing",
  sources: "source loading",
  layers: "layer loading",
  validation: "validation",
  action: "action loading",
  execution: "execution",
} as const;

/**
 * Joins a scope and the phase measured behind it in a measure's name.
 */
export const phaseSeparator = ":";
