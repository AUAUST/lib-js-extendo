import type { CommandPath } from "#declarations";
import type { HelpFacts } from "#extensions/help/types/HelpFacts.ts";

/**
 * What a listed command states only at `paths`, beyond what every path of
 * its listing shares.
 */
export interface HelpMount extends HelpFacts {
  readonly paths: readonly CommandPath[];
}
