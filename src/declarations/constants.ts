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
