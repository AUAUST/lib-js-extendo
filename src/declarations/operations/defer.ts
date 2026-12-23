import { getRunContext } from "#declarations/operations/getRunContext.ts";

/**
 * Has the current run await `cleanup` before it ends, on success, failure and a
 * first signal ending the process alike, the last one deferred first. Its failure
 * fails the run. Disposing what this returns runs it at once instead.
 *
 * @throws {Error} When called outside any program run, once the run has ended,
 * or within one an older copy of the library runs, unable to defer.
 */
export function defer(cleanup: () => unknown): AsyncDisposable {
  const { run } = getRunContext();

  if (run.defer === undefined) {
    throw new Error(
      "The copy of the library running the program is too old to defer: align the versions of the library the command and the program resolve",
    );
  }

  return run.defer(cleanup);
}
