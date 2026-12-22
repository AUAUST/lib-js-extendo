/**
 * The version of what copies of the library running in one process share. Only
 * a change an older copy handles keeps it: an optional member, a report entry
 * kind holding a `LaterEntry`'s text, or a span style, which prints unstyled.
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
