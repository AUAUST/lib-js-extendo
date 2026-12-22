import { isFunction } from "@auaust/toolkit";
import { get } from "@auaust/toolkit/object";

import { loadLazy } from "#engine/utils/loadLazy.ts";

/**
 * Calls `lazy`, an action or engine or what loads it, with `parameters`.
 *
 * @returns The function it loaded, still to call with them, or `undefined` when
 * the call loaded nothing, having done the work itself.
 * @throws {TypeError} When it is, or loads a module holding, no function,
 * naming it as `described`.
 * @throws {TypeError} When it loads a module without a default export.
 * @throws {unknown} What the call throws.
 */
export async function callLazy(
  lazy: unknown,
  parameters: readonly unknown[],
  described: string,
): Promise<((...parameters: unknown[]) => unknown) | undefined> {
  const returned: unknown = await (isFunction(lazy)
    ? lazy(...parameters)
    : lazy);

  if (isFunction(returned)) {
    return returned;
  }

  const loaded = await loadLazy(returned);

  if (isFunction(loaded)) {
    return loaded;
  }

  if (
    !isFunction(lazy) ||
    loaded !== returned ||
    get(loaded, "default") !== undefined
  ) {
    throw new TypeError(
      `${described} loads neither a function nor a module whose default export is one`,
    );
  }
}
