import { getRunContext, type RedirectRequest } from "#declarations";
import { NavigatorLeft } from "#extensions/navigator/errors/NavigatorLeft.ts";
import { createCommandLine } from "#extensions/navigator/factories/createCommandLine.ts";
import { createPrompts } from "#extensions/navigator/factories/createPrompts.ts";
import { askCommand } from "#extensions/navigator/operations/askCommand.ts";
import { askForwarded } from "#extensions/navigator/operations/askForwarded.ts";
import { askParsed } from "#extensions/navigator/operations/askParsed.ts";
import { describePlace } from "#extensions/navigator/operations/describePlace.ts";
import { leavePlace } from "#extensions/navigator/utils/leavePlace.ts";
import type { Navigation, Place } from "#extensions/navigator/types";

/**
 * What a person settled on: the arguments to run, none once the line printed.
 */
interface Settled {
  readonly args?: readonly string[];
}

/**
 * Shows the line running `args` after the run options and asks what to do with
 * it, `undefined` to change it.
 */
async function confirmLine(
  args: readonly string[],
  { line, prompts, request }: Navigation,
): Promise<Settled | undefined> {
  const described = line.describe(args);

  prompts.show(described);

  const picked = await prompts.pick("Run this command?", [
    {
      value: { action: "run" },
      label: "Run it",
    },
    {
      value: { action: "print" },
      label: "Print it alone",
    },
    {
      value: { action: "back" },
      label: "Go back",
    },
  ]);

  if (picked?.action === "run") {
    return { args: [...request.options, ...args] };
  }

  if (picked?.action !== "print") {
    return;
  }

  process.stdout.write(`${described}\n`);

  return {};
}

/**
 * Shows the contract of the command at `place`, asks for its arguments, then
 * what to do with them, `undefined` once the person steps back to the commands.
 */
async function prepareCommand(
  place: Place,
  navigation: Navigation,
): Promise<Settled | undefined> {
  const { inspector, prompts } = navigation;
  const command = place.commands.at(-1) ?? inspector.root;

  function confirm(args: readonly string[]) {
    return confirmLine([...place.path, ...args], navigation);
  }

  await describePlace(place, navigation);

  if (command.kind === "forwarding") {
    return askForwarded(place, navigation, confirm);
  }

  const declared = await inspector.loadDeclarations(command, place.path);

  const { options, arguments: positionals } = declared.failures;

  if (options.length + positionals.length > 0) {
    return void prompts.warn(
      "This command cannot run: its options or arguments fail to load",
    );
  }

  return askParsed(place, declared, navigation, confirm);
}

function holdsCommands({ commands }: Place): boolean {
  const command = commands.at(-1);

  return command?.kind === "parsing" && command.subcommands.length > 0;
}

/**
 * Asks for a command and its arguments until the person settles on
 * some, or leaves.
 */
async function settle(navigation: Navigation): Promise<Settled> {
  let { path, commands }: Place = navigation.request;

  for (;;) {
    const place = await askCommand({ path, commands }, navigation);

    if (place === undefined) {
      return {};
    }

    const settled = await prepareCommand(place, navigation);

    if (settled !== undefined) {
      return settled;
    }

    ({
      path,
      commands,
    } = holdsCommands(place) ? place : (leavePlace(place) ?? place));
  }
}

/**
 * Guides a person from the group `request` reached to the arguments of a command,
 * `undefined` once they leave or have the line printed instead.
 *
 * @throws {unknown} The abort's reason, once they interrupt the run.
 */
export async function navigate(
  request: RedirectRequest,
): Promise<readonly string[] | undefined> {
  const {
    signal,
    run: { program: inspector },
  } = getRunContext();

  if (inspector === undefined) {
    throw new Error("The navigator opens before the run's arguments resolve");
  }

  const prompts = createPrompts({
    input: process.stdin,
    output: process.stderr,
    signal,
  });

  try {
    const { args } = await settle({
      inspector,
      prompts,
      line: createCommandLine(inspector.root.name, request, process.stderr),
      request,
    });

    return args;
  } catch (error) {
    if (error instanceof NavigatorLeft) {
      return;
    }

    throw error;
  }
}
