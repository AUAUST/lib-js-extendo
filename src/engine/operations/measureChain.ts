import { last, map } from "@auaust/toolkit/array";
import { awaitAll } from "@auaust/toolkit/async";

import { readClock } from "#engine/operations/readClock.ts";
import { recordPhase } from "#engine/operations/recordPhase.ts";
import { resolveCommand } from "#engine/operations/resolveCommand.ts";
import type { Resolution } from "#declarations";
import type {
  BrokenResolution,
  CommandMemory,
  ComposedProgram,
} from "#engine/types";

/**
 * Whether the path of `resolution` ends at a command taking its arguments
 * as they come.
 *
 * @pure
 */
function endsForwarding(resolution: Resolution | BrokenResolution): boolean {
  if (resolution.kind === "broken") {
    return false;
  }

  const {
    commands,
  } = resolution.kind === "invocation" ? resolution : resolution.request;

  return last(commands)?.kind === "forwarding";
}

async function measureInvocation(
  composed: ComposedProgram,
  args: readonly string[],
  memory: CommandMemory,
  position: number,
): Promise<Resolution | BrokenResolution> {
  const scope = `invocation ${position}`;
  const start = readClock();

  try {
    return await resolveCommand(composed, args, { memory, scope });
  } finally {
    recordPhase(scope, { start, duration: readClock() - start });
  }
}

/**
 * Resolves each invocation of a chain, or none past the first when that one
 * reaches a forwarding command, returning `undefined`: what follows is no chain
 * but that command's arguments.
 */
export async function measureChain(
  composed: ComposedProgram,
  [leading, ...others]: readonly [readonly string[], ...(readonly string[])[]],
  memory: CommandMemory,
): Promise<(Resolution | BrokenResolution)[] | undefined> {
  const opening = await measureInvocation(composed, leading, memory, 1);

  if (endsForwarding(opening)) {
    return;
  }

  const following = await awaitAll(
    map(others, (invocation, index) => {
      return measureInvocation(composed, invocation, memory, index + 2);
    }),
  );

  return [opening, ...following];
}
