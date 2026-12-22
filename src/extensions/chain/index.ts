export { chain } from "#extensions/chain/declarers/chain.ts";
export { chainNotes } from "#extensions/chain/declarers/chainNotes.ts";

// @barrel types
export type * from "#extensions/chain/types";
// @end

// @barrel utils
export { isChainable } from "#extensions/chain/utils/isChainable.ts";
export { splitInvocations } from "#extensions/chain/utils/splitInvocations.ts";
export type * from "#extensions/chain/utils/isChainable.ts";
export type * from "#extensions/chain/utils/splitInvocations.ts";
// @end
