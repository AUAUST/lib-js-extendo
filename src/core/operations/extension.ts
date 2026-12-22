import { defined, freeze } from "@auaust/toolkit/object";

import { deferRejections } from "#core/utils/deferRejections.ts";
import { toSources } from "#core/utils/toSources.ts";
import type {
  CommandDeclaration,
  CommandEntry,
  CommandRemark,
  CommandSource,
  ExtensionDeclaration,
  ExtensionOptions,
  ExtensionSet,
  ExtensionSplit,
  ExtensionTakeOver,
  ExtensionWrap,
  Source,
} from "#core/types";

type Input<T> = T | readonly T[];

/** @confined */
function toPoint<Point extends { readonly engine: unknown }>(
  point: Point,
): Readonly<Point> {
  deferRejections(point.engine);

  return freeze({ ...point });
}

/**
 * Declares an extension of a run: options every command accepts, commands its
 * root group holds, and engines splitting, setting, taking over or reporting on
 * the run once triggered.
 *
 * @confined
 */
export function extension({
  name,
  options = [],
  commands = [],
  split,
  set,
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
  commands?: Input<Source<CommandEntry | CommandSource>>;
  /**
   * What splits a run into several invocations, and on which option.
   */
  split?: ExtensionSplit;
  /**
   * What sets a run's verbosity or scenario before its output opens, and when.
   */
  set?: ExtensionSet;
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
    ...(split !== undefined && { split: toPoint(split) }),
    ...(set !== undefined && { set: toPoint(set) }),
    ...(takeOver !== undefined && { takeOver: toPoint(takeOver) }),
    ...(wrap !== undefined && { wrap: toPoint(wrap) }),
    ...defined({ remark }),
  });
}
