import { some } from "@auaust/toolkit/array";
import { startsWith } from "@auaust/toolkit/string";

import {
  CommandUsageError,
  type ArgumentDeclaration,
  type CommandPath,
  type OptionDeclaration,
  type ParsingCommandDeclaration,
} from "#declarations";
import { describeCommandUsage } from "#engine/utils/describeCommandUsage.ts";
import type { Misspellings, ParseToken } from "#engine/types";

/**
 * Adds the usage error of an unknown option, noting the flags its suggestion
 * chooses from, or of a boolean one given a value.
 *
 * @confined
 */
export function rejectOption(
  {
    index,
    name,
    rawName,
    inlineValue,
  }: Extract<ParseToken, { kind: "option" }>,
  raw: string,
  {
    declaration,
    declared,
    firstName,
    known,
    path,
  }: {
    readonly declaration: ParsingCommandDeclaration;
    readonly declared: readonly ArgumentDeclaration[];
    readonly firstName: number;
    readonly known: ReadonlyMap<string, OptionDeclaration>;
    readonly path: CommandPath;
  },
  {
    errors,
    misspelled,
  }: {
    readonly errors: CommandUsageError[];
    readonly misspelled: Misspellings;
  },
): void {
  const isLong = startsWith(rawName, "--");

  if (isLong && some(declared, (argument) => argument.name === name)) {
    return void errors.push(
      new CommandUsageError(
        `unknown option '${rawName}': '${name}' is a positional argument; usage: ${[...path, describeCommandUsage(declaration, declared)].join(" ")}`,
      ),
    );
  }

  if (isLong && inlineValue === true && known.has(name)) {
    return void errors.push(
      new CommandUsageError(`option '${rawName}' takes no value: '${raw}'`),
    );
  }

  const isEarly = !known.has(name) && index < firstName;

  const error = new CommandUsageError(
    `unknown option '${inlineValue === true ? raw : rawName}'${isEarly ? ": a command's option goes after that command" : ""}`,
  );

  errors.push(error);

  if (isLong && inlineValue !== true) {
    misspelled.set(error, {
      name: rawName,
      candidates: [...known.keys()].map((flag) => `--${flag}`),
    });
  }
}
