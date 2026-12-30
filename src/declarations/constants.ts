/**
 * The version of what copies of the library running in one process share, which
 * changes, whatever the release, unless copies still run what older ones since
 * 0.3.0 declare or launch, and older ones handle what is new: optional members,
 * a `LaterEntry`'s text, span styles printing unstyled.
 */
export const protocolVersion = 1;

/**
 * The global property holding the process's run contexts, the same in every
 * protocol version.
 */
export const runContextsKey = Symbol.for("@auaust/extendo/run-contexts");

/**
 * The property holding the protocol version of a usage error, the same in every
 * protocol version, as is the main entry exporting that error, where a launch
 * reads the version of a project's copy.
 */
export const usageErrorKey = Symbol.for("@auaust/extendo/usage-error");
