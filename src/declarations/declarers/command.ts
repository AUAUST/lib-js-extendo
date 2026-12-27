import { freeze, isArray } from "@auaust/toolkit";
import { defined } from "@auaust/toolkit/object";

import { checkCommandNames } from "#declarations/utils/checkCommandNames.ts";
import { deferRejections } from "#declarations/utils/deferRejections.ts";
import { toSources } from "#declarations/utils/toSources.ts";
import type {
  Annotation,
  ArgumentDeclaration,
  CommandAction,
  CommandInvocation,
  CommandPath,
  DeclaredParameters,
  FailureDescriber,
  OptionDeclaration,
  ParsingCommandDeclaration,
  PathLazy,
  Source,
  SubcommandSource,
} from "#declarations/types";

type PathParameters = [path: CommandPath];

type ArgumentSource = Source<ArgumentDeclaration, PathParameters>;

type OptionSource = Source<OptionDeclaration, PathParameters>;

type SourceInput<T> = T | readonly T[];

type LoadedParameters<Action> = Awaited<
  Action extends (...parameters: never) => infer Returned ? Returned : Action
> extends infer Loaded
  ? Loaded extends (...parameters: infer Parameters) => unknown
    ? Parameters
    : Loaded extends { default(...parameters: infer Parameters): unknown }
      ? Parameters
      : never
  : never;

/**
 * The parameters of the action `Action` loads, or its own when it loads none.
 */
type ActionParameters<Action> = [LoadedParameters<Action>] extends [never]
  ? Action extends (...parameters: infer Parameters) => unknown
    ? Parameters
    : []
  : LoadedParameters<Action>;

interface CommandInput<
  Arguments extends SourceInput<ArgumentSource>,
  Options extends SourceInput<OptionSource>,
> {
  readonly name: string;
  readonly aliases?: readonly string[];
  readonly description?: PathLazy<string>;
  /**
   * What the command states for extensions, as their annotations write it.
   */
  readonly annotations?: readonly Annotation[];
  readonly arguments?: Arguments;
  /**
   * Options, those given lazily loading before the command parses or
   * shows its help.
   */
  readonly options?: Options;
  /**
   * Commands, mounts and sources of them, which routing tries in order. Mount a
   * command to load it only once named; give a function only for a list whose
   * names are unknown beforehand, since routing calls it to learn them.
   */
  readonly subcommands?: SourceInput<SubcommandSource>;
  /**
   * The output scenario a run invoking the command or one below prints for, usage
   * failures included, unless an extension sets another, as `--output` does.
   */
  readonly scenario?: string;
  /**
   * Describes each failure of a run invoking the command or one below,
   * causes included, unless one below declares its own; debug verbosity
   * adds the originals.
   */
  readonly describe?: FailureDescriber;
}

/**
 * Declares a command, or a group of `subcommands` running its action when no
 * subcommand is named.
 *
 * @throws {TypeError} When it declares neither an action nor subcommands, or
 * routing can match no argument to one of its names.
 * @confined
 */
// @debt an inline `action` naming two parameters or more gets each typed as the union of all, so it states their types itself or loads a typed function
// @debt a `parse` must name every parameter, the invocation included, since `NoInfer` around its whole parameter tuple keeps TypeScript from accepting a shorter list
export function command<
  const Arguments extends SourceInput<ArgumentSource> = [],
  const Options extends SourceInput<OptionSource> = [],
  const Action extends CommandAction<never> = CommandAction<never>,
>(
  input: CommandInput<Arguments, Options> & {
    /**
     * The action or what loads it, receiving what `parse` returns.
     */
    readonly action: Action;
    /**
     * Maps each argument's value, the options' keyed by name when any is declared,
     * and the invocation to the action's parameters.
     */
    parse(
      ...parameters: NoInfer<
        [...DeclaredParameters<Arguments, Options>, CommandInvocation]
      >
    ): NoInfer<[...ActionParameters<Action>]>;
  },
): ParsingCommandDeclaration;
export function command<
  const Arguments extends SourceInput<ArgumentSource> = [],
  const Options extends SourceInput<OptionSource> = [],
>(
  input: CommandInput<Arguments, Options> & {
    /**
     * The action or what loads it, receiving each argument's value, then the
     * options' keyed by name when any is declared.
     */
    readonly action?: CommandAction<
      NoInfer<DeclaredParameters<Arguments, Options>>
    >;
  },
): ParsingCommandDeclaration;
export function command({
  name,
  aliases = [],
  description,
  annotations = [],
  arguments: declared = [],
  options = [],
  subcommands = [],
  scenario,
  describe,
  action,
  parse,
}: CommandInput<SourceInput<ArgumentSource>, SourceInput<OptionSource>> & {
  readonly action?: unknown;
  parse?(...parameters: unknown[]): readonly unknown[];
}): ParsingCommandDeclaration {
  checkCommandNames([name, ...aliases]);

  if (
    action === undefined &&
    isArray(subcommands) &&
    subcommands.length === 0
  ) {
    throw new TypeError(
      `The ${name} command declares neither an action nor subcommands`,
    );
  }

  return freeze({
    kind: "parsing",
    name,
    aliases: freeze([...aliases]),
    annotations: freeze([...annotations]),
    arguments: toSources(declared),
    options: toSources(options),
    subcommands: toSources(subcommands),
    ...defined({
      description: deferRejections(description),
      scenario,
      describe,
      action: deferRejections(action),
      parse,
    }),
  });
}
