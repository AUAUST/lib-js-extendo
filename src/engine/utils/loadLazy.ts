import { isFunction, isObject } from "@auaust/toolkit";
import { join } from "@auaust/toolkit/array";
import { getOwn, keys } from "@auaust/toolkit/object";

import type { Lazy, Loadable } from "#declarations";

function isModuleNamespace<T>(
  loaded: Loadable<T>,
): loaded is { readonly default: T } {
  if (Object.prototype.toString.call(loaded) === "[object Module]") {
    return true;
  }

  return isObject(loaded) && getOwn(loaded, "__esModule") === true;
}

/**
 * The value `lazy` loads, called with `parameters` when it is a function; a
 * module namespace, native or marking `__esModule`, gives its default export.
 *
 * @throws {TypeError} When a namespace has no default export.
 */
export async function loadLazy<T, Parameters extends readonly unknown[] = []>(
  lazy: Lazy<T, Parameters>,
  ...parameters: Parameters
): Promise<T> {
  const loaded: Loadable<T> = await (isFunction(lazy)
    ? lazy(...parameters)
    : lazy);

  if (!isModuleNamespace(loaded)) {
    return loaded;
  }

  const names = keys(loaded);

  if (!names.includes("default")) {
    throw new TypeError(
      `A lazily loaded module exporting ${names.length === 0 ? "nothing" : join(names, ", ")} has no default export: export its value as default, or select the export by name in the loader, as in \`const { name } = await import("…"); return name;\``,
    );
  }

  return loaded.default;
}
