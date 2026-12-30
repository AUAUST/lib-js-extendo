import { freeze } from "@auaust/toolkit/object";

import { chain } from "#extensions/chain";
import { help } from "#extensions/help";
import { navigator } from "#extensions/navigator";
import { output } from "#extensions/output";
import { timings } from "#extensions/timings";
import { verbosity } from "#extensions/verbosity";
import type { ExtensionDeclaration } from "#declarations";

/**
 * The extensions a run given none uses, in the order help lists their options.
 */
export const defaultExtensions: readonly ExtensionDeclaration[] = freeze([
  verbosity,
  output,
  timings,
  help,
  navigator,
  chain,
]);
