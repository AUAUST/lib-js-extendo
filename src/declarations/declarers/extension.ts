import { defined, freeze } from "@auaust/toolkit/object";

import { deferRejections } from "#declarations/utils/deferRejections.ts";
import { toSources } from "#declarations/utils/toSources.ts";
import type {
  CommandDeclaration,
  CommandRemark,
  ExtensionDeclaration,
  ExtensionOptions,
  ExtensionRedirect,
  ExtensionSet,
  ExtensionSplit,
  ExtensionTakeOver,
  ExtensionWrap,
  SubcommandSource,
} from "#declarations/types";

type Input<T> = T | readonly T[];

/** @confined */
function toPoint<Point extends { readonly engine: unknown }>(
  point: Point | undefined,
): Readonly<Point> | undefined {
  if (point === undefined) {
    return;
  }

  deferRejections(point.engine);

  return freeze({ ...point });
}

/**
 * Declares an extension of a run: options every command accepts, commands its
 * root group holds, and engines splitting, setting, redirecting, taking over or
 * reporting on the run once triggered.
 *
 * @confined
 */
export function extension({
  name,
  options = [],
  commands = [],
  split,
  set,
  redirect,
  takeOver,
  wrap,
  remark,
}: {
  /**
   * Names it in configuration errors and in the annotations it reads.
   */
  name: string;
  /**
   * Accepted by every command but a forwarding one; a function receives the
   * scenarios the run may print for.
   */
  options?: Input<ExtensionOptions>;
  /**
   * Held by the program's root when it is a group, before a shadowable source's.
   */
  commands?: Input<SubcommandSource>;
  /**
   * What splits a run into several invocations, and on which option.
   */
  split?: ExtensionSplit;
  /**
   * What sets a run's verbosity or scenario before its output opens, and when.
   */
  set?: ExtensionSet;
  /**
   * What finds the arguments to run in place of those naming no command, and when.
   */
  redirect?: ExtensionRedirect;
  /**
   * What answers a run instead of its command, and when.
   */
  takeOver?: ExtensionTakeOver;
  /**
   * What reports on a run once it ends, and when.
   */
  wrap?: ExtensionWrap;
  /**
   * What it states of a command to whatever describes commands.
   */
  remark?(command: CommandDeclaration): CommandRemark;
}): ExtensionDeclaration {
  return freeze({
    kind: "extension",
    name,
    options: toSources(options),
    commands: toSources(commands),
    ...defined({
      split: toPoint(split),
      set: toPoint(set),
      redirect: toPoint(redirect),
      takeOver: toPoint(takeOver),
      wrap: toPoint(wrap),
      remark,
    }),
  });
}
