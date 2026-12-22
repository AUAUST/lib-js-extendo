/**
 * The global property holding what answers for programs in place of processes,
 * which every copy of the library reads: change what it holds only as an
 * older copy handles.
 */
export const executableAnswersKey = Symbol.for(
  "@auaust/extendo/executable-answers",
);
