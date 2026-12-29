import { every, find, includes, some } from "@auaust/toolkit/array";

import type { CommandDeclaration } from "#declarations";

/**
 * The subcommands each group under a command provides, every source loaded.
 */
export type Provided = ReadonlyMap<
  CommandDeclaration,
  readonly CommandDeclaration[]
>;

function isFoldable(declaration: CommandDeclaration): boolean {
  return (
    declaration.kind === "parsing" &&
    declaration.action === undefined &&
    declaration.subcommands.length > 0
  );
}

function holdsAll(
  holder: CommandDeclaration,
  held: CommandDeclaration,
  provided: Provided,
): boolean {
  const holding = provided.get(holder) ?? [];
  const heldCommands = provided.get(held) ?? [];

  return (
    heldCommands.length > 0 &&
    every(heldCommands, (subcommand) => {
      return includes(holding, subcommand);
    })
  );
}

/**
 * Sorts the subcommands of a group into listings: each its own, but sibling
 * groups without an action whose subcommands one holds all of the other's.
 *
 * @confined
 */
export function foldSiblings(
  subcommands: readonly CommandDeclaration[],
  provided: Provided,
): CommandDeclaration[][] {
  const listings: CommandDeclaration[][] = [];

  for (const subcommand of subcommands) {
    const listing = isFoldable(subcommand)
      ? find(listings, (members) => {
          return some(members, (member) => {
            return (
              isFoldable(member) &&
              (holdsAll(member, subcommand, provided) ||
                holdsAll(subcommand, member, provided))
            );
          });
        })
      : undefined;

    if (listing === undefined) {
      listings.push([subcommand]);
    } else {
      listing.push(subcommand);
    }
  }

  return listings;
}
