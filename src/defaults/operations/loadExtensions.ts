import { isNotFunction } from "@auaust/toolkit/guard";

import type { ExtensionDeclaration } from "#declarations";
import type { RunExtensions } from "#defaults/types";

/**
 * The extensions `given` states, loading the default ones only for a run given
 * none or composing its own from them.
 */
export async function loadExtensions(
  given: RunExtensions | undefined,
): Promise<readonly ExtensionDeclaration[]> {
  if (given !== undefined && isNotFunction(given)) {
    return given;
  }

  const { defaultExtensions } = await import("#extensions");

  return given === undefined ? defaultExtensions : given(defaultExtensions);
}
