import {
  every,
  find,
  flatMap,
  includes,
  map,
  some,
} from "@auaust/toolkit/array";
import { awaitAll } from "@auaust/toolkit/async";
import { assign, freeze } from "@auaust/toolkit/object";

import { helpAnnotation } from "#extensions/help/declarers/helpAnnotation.ts";
import { describeHelpOptions } from "#extensions/help/operations/describeHelpOptions.ts";
import { loadHelpFacts } from "#extensions/help/operations/loadHelpFacts.ts";
import { splitHelpFacts } from "#extensions/help/utils/splitHelpFacts.ts";
import type {
  CommandDeclaration,
  CommandPath,
  OptionDeclaration,
  ProgramInspector,
  TakeOverRequest,
} from "#declarations";
import type {
  HelpDescription,
  HelpListing,
  HelpUnavailable,
} from "#extensions/help/types";

interface Mounted {
  readonly declaration: CommandDeclaration;
  readonly path: CommandPath;
  /**
   * Whether the command is plumbing, declared so or below a plumbing command.
   */
  readonly plumbing: boolean;
}

/**
 * The subcommands each group under a command provides, every source loaded.
 */
type Provided = ReadonlyMap<CommandDeclaration, readonly CommandDeclaration[]>;

/**
 * What loading every group under a command records apart from the subcommands.
 */
interface Omitted {
  readonly unavailable: HelpUnavailable[];
  readonly failures: unknown[];
}

function isPlumbing(declaration: CommandDeclaration): boolean {
  return helpAnnotation.read(declaration).plumbing === true;
}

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
function foldSiblings(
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

/**
 * Walks the commands under `declaration` at `path`, depth first, listing each
 * declaration once at every path mounting it, sibling groups folded.
 *
 * @confined
 */
function collectListings(target: Mounted, provided: Provided): Mounted[][] {
  const listings: Mounted[][] = [[target]];
  const owners = new Map<CommandDeclaration, Mounted[]>();

  function visit(
    parent: CommandDeclaration,
    parentPath: CommandPath,
    parentPlumbing: boolean,
  ) {
    for (const members of foldSiblings(provided.get(parent) ?? [], provided)) {
      const listing = (
        map(members, (member) => {
          return owners.get(member);
        }).find((owned) => {
          return owned !== undefined;
        }) ?? []
      );

      if (listing.length === 0) {
        listings.push(listing);
      }

      for (const member of members) {
        const memberPath = freeze([...parentPath, member.name]);
        const memberPlumbing = parentPlumbing || isPlumbing(member);

        owners.set(member, listing);

        listing.push({
          declaration: member,
          path: memberPath,
          plumbing: memberPlumbing,
        });

        visit(member, memberPath, memberPlumbing);
      }
    }
  }

  visit(target.declaration, target.path, target.plumbing);

  return listings;
}

/**
 * Loads every source of each group under `declaration` at `path`, recording
 * in `provided` the subcommands each provides, in `omitted` each mount its
 * check reports unavailable and the error of each loader, check and mount
 * failing to load.
 *
 * @throws {TypeError} When two sources of a group that load provide one name,
 * the later not shadowable.
 */
async function loadGroups(
  inspector: ProgramInspector,
  { declaration, path }: Pick<Mounted, "declaration" | "path">,
  provided: Map<CommandDeclaration, readonly CommandDeclaration[]>,
  omitted: Omitted,
): Promise<void> {
  if (
    declaration.kind !== "parsing" ||
    declaration.subcommands.length === 0 ||
    provided.has(declaration)
  ) {
    return;
  }

  provided.set(declaration, []);

  const listed = await inspector.list(declaration, [
    inspector.root.name,
    ...path,
  ]);

  provided.set(declaration, listed.commands);

  omitted.unavailable.push(
    ...map(listed.unavailable, ({ name, aliases, reason }) => {
      return freeze({
        path: freeze([...path, name]),
        aliases,
        reason,
      });
    }),
  );

  omitted.failures.push(...listed.failures);

  await awaitAll(
    listed.commands.map((subcommand) => {
      return loadGroups(
        inspector,
        { declaration: subcommand, path: freeze([...path, subcommand.name]) },
        provided,
        omitted,
      );
    }),
  );
}

function readKind({ declaration }: Mounted): HelpListing["kind"] {
  if (declaration.kind === "forwarding") {
    return "forwarding";
  }

  return declaration.subcommands.length > 0 ? "group" : "command";
}

/**
 * Without plumbing, `provided` keeping only the subcommands that are not plumbing.
 *
 * @pure
 */
function dropPlumbing(provided: Provided): Provided {
  return new Map(
    [...provided].map(([group, subcommands]) => {
      return [
        group,
        subcommands.filter((subcommand) => {
          return !isPlumbing(subcommand);
        }),
      ];
    }),
  );
}

/**
 * Describes the contract of every command under `declaration` at `path`, loading
 * their sources and layers but no action; plumbing commands below a target that
 * is not plumbing list only on `--plumbing`.
 *
 * @throws {TypeError} When two sources of a group that load provide one name,
 * the later not shadowable, or one source provides a name twice.
 */
export async function describeHelp(
  inspector: ProgramInspector,
  { path, commands }: Pick<TakeOverRequest, "path" | "commands">,
): Promise<HelpDescription> {
  const declaration = commands.at(-1) ?? inspector.root;
  const plumbing = some(commands, isPlumbing);
  const groups = new Map<CommandDeclaration, readonly CommandDeclaration[]>();
  const unavailable: HelpUnavailable[] = [];
  const failures: unknown[] = [];

  const declared = new Set<OptionDeclaration>();

  const context = { inspector, failures };

  await loadGroups(
    inspector,
    {
      declaration,
      path,
    },
    groups,
    {
      unavailable,
      failures,
    },
  );

  const provided = inspector.values.plumbing === true || plumbing
    ? groups
    : dropPlumbing(groups);

  const listings = await awaitAll(
    collectListings(
      {
        declaration,
        path,
        plumbing,
      },
      provided,
    ).map(async (members): Promise<HelpListing> => {
      const [first] = members;

      if (first === undefined) {
        throw new Error("A help listing holds no command");
      }

      const all = await awaitAll(
        members.map((member) => {
          return loadHelpFacts(
            member,
            provided.get(member.declaration) ?? [],
            context,
          );
        }),
      );

      for (const { options } of all) {
        for (const option of options) {
          declared.add(option);
        }
      }

      const [loaded] = all;

      if (loaded === undefined) {
        throw new Error("A help listing describes no command");
      }

      const paths = freeze(
        members.map((member) => {
          return member.path;
        }),
      );

      const remarks = inspector.remark(first.declaration);

      return freeze({
        ...assign({}, ...map(remarks, ({ data }) => data)),
        paths,
        kind: readKind(first),
        usage: loaded.usage,
        remarks: freeze(flatMap(remarks, ({ text = [] }) => text)),
        plumbing: first.plumbing,
        ...splitHelpFacts(
          paths,
          all.map(({ facts }) => {
            return facts;
          }),
        ),
      });
    }),
  );

  const contract = freeze({
    program: inspector.root.name,
    runOptions: freeze(
      await describeHelpOptions(
        inspector.options,
        [...inspector.options, ...declared],
        { ...context, path },
      ),
    ),
    unavailable: unavailable.length,
    listings: freeze(listings),
  });

  return freeze({
    contract,
    unavailable: freeze(unavailable),
    failures: freeze([...new Set(failures)]),
  });
}
