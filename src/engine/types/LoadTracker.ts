/**
 * Calls `load` and gives back what it loads, observing how long it takes.
 */
export type LoadTracker = <Loaded>(
  load: () => Promise<Loaded>,
) => Promise<Loaded>;
