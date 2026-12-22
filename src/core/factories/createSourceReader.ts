import { isArray, isFunction, isObject } from "@auaust/toolkit";
import { join } from "@auaust/toolkit/array";

import { deferRejections } from "#core/utils/deferRejections.ts";
import { loadLazy } from "#core/utils/loadLazy.ts";
import type { SourceList, SourceReader } from "#core/apis";
import type { CommandPath, OpenedSource } from "#core/types";

type AnyIterable = Iterable<unknown> | AsyncIterable<unknown>;

function isIterable(value: unknown): value is AnyIterable {
  return (
    isObject(value) &&
    (Symbol.iterator in value || Symbol.asyncIterator in value)
  );
}

function listArray(values: readonly unknown[]): SourceList {
  return {
    at(index) {
      return index < values.length ? { value: values[index] } : undefined;
    },
  };
}

/**
 * Lists `iterable`, advancing it only as far as asked and keeping what it gave.
 */
function listIterable(iterable: AnyIterable): SourceList {
  const steps: Promise<IteratorResult<unknown>>[] = [];

  let iterator: Iterator<unknown> | AsyncIterator<unknown> | undefined;

  async function advance(
    previous: Promise<IteratorResult<unknown>> | undefined,
  ): Promise<IteratorResult<unknown>> {
    const last = await previous;

    if (last?.done === true) {
      return last;
    }

    iterator ??= Symbol.asyncIterator in iterable
      ? iterable[Symbol.asyncIterator]()
      : iterable[Symbol.iterator]();

    return iterator.next();
  }

  return {
    async at(index) {
      while (steps.length <= index) {
        steps.push(advance(steps.at(-1)));
      }

      const step = await steps[index];

      return step === undefined || step.done === true
        ? undefined
        : { value: step.value };
    },
  };
}

/**
 * Creates a reader keeping what it reads for as long as it lives.
 *
 * @pure
 */
export function createSourceReader(): SourceReader {
  const called = new Map<unknown, Map<string, Promise<unknown>>>();
  const lists = new Map<AnyIterable, SourceList>();

  /** @effectful */
  function load(lazy: unknown, path?: CommandPath): Promise<unknown> {
    if (!isFunction(lazy)) {
      return loadLazy<unknown>({
        load: () => {
          return lazy;
        },
      });
    }

    const key = join(path ?? [], " ");
    const calls = called.get(lazy) ?? new Map<string, Promise<unknown>>();

    const pending = (
      calls.get(key) ??
      loadLazy<unknown>({
        load: () => {
          return path === undefined ? lazy() : lazy(path);
        },
      })
    );

    calls.set(key, pending);
    called.set(lazy, calls);

    return pending;
  }

  /** @effectful */
  async function open(
    source: unknown,
    path?: CommandPath,
  ): Promise<OpenedSource> {
    const value = isArray(source) ? source : await load(source, path);

    if (isArray(value)) {
      return { kind: "list", list: listArray(deferRejections(value)) };
    }

    if (!isIterable(value)) {
      return { kind: "value", value };
    }

    const list = lists.get(value) ?? listIterable(value);

    lists.set(value, list);

    return { kind: "list", list };
  }

  /** @effectful */
  async function gather(
    source: unknown,
    path?: CommandPath,
  ): ReturnType<SourceReader["gather"]> {
    const children: ReturnType<SourceReader["gather"]>[] = [];
    const failures: unknown[] = [];

    try {
      const opened = await open(source, path);

      if (opened.kind === "value") {
        return { values: [opened.value], failures };
      }

      for (let index = 0; ; index += 1) {
        const entry = await opened.list.at(index);

        if (entry === undefined) {
          break;
        }

        children.push(gather(entry.value, path));
      }
    } catch (error) {
      failures.push(error);
    }

    const gathered = await Promise.all(children);

    return {
      values: gathered.flatMap(({ values }) => {
        return values;
      }),
      failures: [
        ...gathered.flatMap((each) => {
          return each.failures;
        }),
        ...failures,
      ],
    };
  }

  return {
    load,
    open,
    gather,
  };
}
