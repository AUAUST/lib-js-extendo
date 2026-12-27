import { freeze, isArray } from "@auaust/toolkit";
import { every, flatMap, map, some } from "@auaust/toolkit/array";
import { defined, values } from "@auaust/toolkit/object";

import type { CommandPath } from "#declarations";
import type { HelpFacts, HelpMount } from "#extensions/help/types";

function isSame(first: unknown, second: unknown): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}

function keepShared<Item>(
  lists: readonly (readonly Item[])[],
): readonly Item[] {
  const [first = [], ...others] = lists;

  return freeze(
    first.filter((item) => {
      return every(others, (list) => {
        return some(list, (other) => {
          return isSame(item, other);
        });
      });
    }),
  );
}

function keepOwn<Item>(
  list: readonly Item[],
  shared: readonly Item[],
): readonly Item[] {
  return freeze(
    list.filter((item) => {
      return !some(shared, (other) => {
        return isSame(item, other);
      });
    }),
  );
}

function readShared(
  all: readonly HelpFacts[],
  pick: (facts: HelpFacts) => string | undefined,
): string | undefined {
  const [first, ...others] = map(all, pick);

  return every(others, (other) => {
    return other === first;
  })
    ? first
    : undefined;
}

/**
 * Splits the facts `all` of each of a listing's `paths` into those every path
 * shares and mounts holding the rest, one per group of paths stating the same.
 *
 * @pure
 */
export function splitHelpFacts(
  paths: readonly CommandPath[],
  all: readonly HelpFacts[],
): HelpFacts & { readonly mounts: readonly HelpMount[] } {
  const shared = defined({
    description: readShared(all, (facts) => facts.description),
    consider: readShared(all, (facts) => facts.consider),
    aliases: keepShared(map(all, (facts) => facts.aliases)),
    arguments: keepShared(map(all, (facts) => facts.arguments)),
    options: keepShared(map(all, (facts) => facts.options)),
    subcommands: keepShared(map(all, (facts) => facts.subcommands)),
    after: readShared(all, (facts) => facts.after),
  });

  const mounts = flatMap(all, (facts, index) => {
    const path = paths[index];

    const own: HelpFacts = defined({
      description: shared.description === undefined
        ? facts.description
        : undefined,
      consider: shared.consider === undefined ? facts.consider : undefined,
      aliases: keepOwn(facts.aliases, shared.aliases),
      arguments: keepOwn(facts.arguments, shared.arguments),
      options: keepOwn(facts.options, shared.options),
      subcommands: keepOwn(facts.subcommands, shared.subcommands),
      after: shared.after === undefined ? facts.after : undefined,
    });

    const isEmpty = every(values(own), (value) => {
      return isArray(value) && value.length === 0;
    });

    return isEmpty || path === undefined ? [] : { own, path };
  });

  const grouped = Map.groupBy(mounts, ({ own }) => JSON.stringify(own));

  return freeze({
    ...shared,
    mounts: freeze(
      [...grouped.values()].flatMap((group): HelpMount[] => {
        return group.slice(0, 1).map(({ own }) => {
          return freeze({
            ...own,
            paths: freeze(map(group, ({ path }) => path)),
          });
        });
      }),
    ),
  });
}
