import type { CommandUsageError } from "#declarations/errors/CommandUsageError.ts";
import type { CommandDeclaration } from "#declarations/types/CommandDeclaration.ts";
import type { CommandPath } from "#declarations/types/CommandPath.ts";
import type { ExtensionDeclaration } from "#declarations/types/ExtensionDeclaration.ts";
import type { FailureDescriber } from "#declarations/types/FailureDescriber.ts";
import type { OptionDeclaration } from "#declarations/types/OptionDeclaration.ts";
import type { ResolvedOptions } from "#declarations/types/ResolvedOptions.ts";
import type { TakeOverRequest } from "#declarations/types/TakeOverRequest.ts";

interface ResolvedInvocation extends ResolvedOptions {
  readonly kind: "invocation";
  readonly path: CommandPath;
  readonly declaration: CommandDeclaration;
  /**
   * The program's root, then each command of `path`.
   */
  readonly commands: readonly [CommandDeclaration, ...CommandDeclaration[]];
  /**
   * The command's own options given.
   */
  readonly commandOptions: readonly OptionDeclaration[];
  /**
   * The parameters the command's action receives.
   */
  readonly parameters: readonly unknown[];
  /**
   * The scenario the deepest command of the path declaring one prints for.
   */
  readonly scenario?: string;
  /**
   * Describes the invocation's failures: the deepest command of the path
   * declaring one.
   */
  readonly describe?: FailureDescriber;
}

interface ResolvedTakeOver extends ResolvedOptions {
  readonly kind: "takeOver";
  readonly path: CommandPath;
  /**
   * The extension answering instead of the command.
   */
  readonly extension: ExtensionDeclaration;
  readonly request: TakeOverRequest;
}

interface ResolutionFailure extends ResolvedOptions {
  readonly kind: "failure";
  /**
   * The path as far as it resolved.
   */
  readonly path: CommandPath;
  readonly errors: readonly CommandUsageError[];
  /**
   * What an extension answering the failure receives.
   */
  readonly request: TakeOverRequest;
  /**
   * The scenario the deepest command of the path as far as it resolved
   * declaring one prints for.
   */
  readonly scenario?: string;
}

/**
 * What an argv resolves to against a program: the invocation to run, an extension
 * taking over, or every usage error found.
 */
export type Resolution =
  | ResolvedInvocation
  | ResolvedTakeOver
  | ResolutionFailure;
