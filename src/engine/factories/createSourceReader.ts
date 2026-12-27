import { isArray, isFunction } from "@auaust/toolkit";
import { flatMap, join } from "@auaust/toolkit/array";
import { awaitAll } from "@auaust/toolkit/async";
import { getOrSet } from "@auaust/toolkit/maplike";

import { deferRejections, type CommandPath } from "#declarations";
import { loadLazy } from "#engine/utils/loadLazy.ts";
import type { SourceReader } from "#engine/apis";
import type { Gathered } from "#engine/types";

async function read(lazy: unknown, path?: CommandPath): Promise<unknown> {
  return deferRejections(
    await loadLazy<unknown, unknown[]>(
      lazy,
      ...(path === undefined ? [] : [path]),
    ),
  );
}

/**
 * Creates a reader keeping what it reads for as long as it lives.
 *
 * @pure
 */
export function createSourceReader(): SourceReader {
  const called = new Map<unknown, Map<string, Promise<unknown>>>();

  /** @effectful */
  function load(lazy: unknown, path?: CommandPath): Promise<unknown> {
    if (!isFunction(lazy)) {
      return read(lazy);
    }

    const calls = getOrSet(called, lazy, () => {
      return new Map();
    });

    return getOrSet(calls, join(path ?? [], " "), () => {
      return read(lazy, path);
    });
  }

  /** @effectful */
  async function gather(
    source: unknown,
    path?: CommandPath,
  ): Promise<Gathered> {
    try {
      const value = await load(source, path);

      if (!isArray(value)) {
        return { values: [value], failures: [] };
      }

      const gathered = await awaitAll(
        value.map((child) => {
          return gather(child, path);
        }),
      );

      return {
        values: flatMap(gathered, ({ values }) => {
          return values;
        }),
        failures: flatMap(gathered, ({ failures }) => {
          return failures;
        }),
      };
    } catch (error) {
      return { values: [], failures: [error] };
    }
  }

  return {
    load,
    gather,
  };
}
