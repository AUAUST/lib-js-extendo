# @auaust/extendo

Declare commands, run them and report their output: a small engine, and parts a program picks, replaces or adds. A run loads only what it uses.

```sh
pnpm add @auaust/extendo
```

This page says what each part does. For which to choose, and the traps, a project whose agents run on `@auaust/metalbrain` and whose `extensions` list `@auaust/extendo` reads `pnpm metalbrain guide cli`.

## Declare a program

```ts
// greet.ts
import { argument, command, option } from "@auaust/extendo";

export const greet = command({
  name: "greet",
  description: "Greet someone.",
  arguments: [argument({ name: "name", description: "who to greet" })],
  options: [
    option({
      name: "loud",
      type: "boolean",
      short: "l",
      description: "greet in capitals",
    }),
  ],
  async action() {
    const { greetSomeone } = await import("./greetSomeone.ts");

    return greetSomeone;
  },
});
```

```ts
// greetSomeone.ts
import { getReporter } from "@auaust/extendo";

export function greetSomeone(
  name: string,
  { loud = false }: { loud?: boolean | undefined },
): void {
  const greeting = `Hello ${name}`;

  getReporter().log(loud ? greeting.toUpperCase() : greeting);
}
```

```ts
// program.ts
import { command, commandMount, program } from "@auaust/extendo";

export const demo = program({
  root: command({
    name: "demo",
    description: "Greet people.",
    subcommands: [
      commandMount({
        name: "greet",
        origin: "./greet.ts",
        async load() {
          const { greet } = await import("./greet.ts");

          return greet;
        },
      }),
    ],
  }),
});
```

A mount loads its command only once it is named or listed, so a program starts as fast with a hundred commands as with one. Use one for each command whose name you know. A function among `subcommands` is for names known only once it runs: it loads a list of commands, or a `commandSource`, and routing calls it to learn them, before it can tell whether one matches. It loads no single command, whose name it would hide. `directorySource`, from `@auaust/extendo/discovery`, mounts the programs of a directory.

## Run it

```ts
// cli.ts
import { launch } from "@auaust/extendo/launch";

await launch(async () => {
  const { demo } = await import("./program.ts");

  return { program: demo };
});
```

```sh
node cli.ts greet Ada --loud
node cli.ts --help
```

`launch` turns on Node's compile cache, then loads the program. `runProgram`, from the main entry, runs a program already loaded. Either loads the engine: a module declaring commands never does.

`extensions` replaces the default extensions, or composes them: `(defaults) => [...defaults, version("1.2.3")]`.

### Run a project's commands on its own copy

A program serving projects, as a tool running their scripts does, may resolve an older `@auaust/extendo` than the project. Name the project, and its copy runs the commands you choose:

```ts
// tool.ts
await launch(async () => {
  const { tool, script } = await import("./program.ts");

  return {
    program: tool,
    extensions: (defaults) => [...defaults, version("1.2.3")],
    project: {
      directory: process.cwd(),
      runs({ commands }) {
        return commands.some((each) => script.read(each).served);
      },
    },
  };
});
```

Here `script` is an `annotation` the program states on the mounts of the project's scripts. `runs` receives the path the arguments lead to and its commands, once per chained command, one chosen being enough for the whole chain.

- The project's copy supplies the engine, the default output and the default extensions together. Leave `output` out and give `extensions` as a function: an output or a list you give stays yours.
- Your copy runs the program when the project has none or an older one. At equal versions the project's runs it.
- When the two copies differ, a chosen command resolves twice, on your copy to choose and on the project's to run. Leave `runs` out when every command belongs on the project's copy: yours then loads no engine. Any other command, or a project sharing your copy, resolves once.
- A copy runs programs declared with any older copy of its protocol version, from 0.3.0 on. A release breaking that changes the protocol version, below 1.0.0 too, and a run needing two protocol versions fails, naming the versions to align.

`--help` after a group's path, or the program alone, prints the whole contract of that group and of its direct subcommands. Deeper commands print in overview: their usage, which names their arguments and marks `[options]`, their description and when to consider them. Ask help at their group for the rest, or `--output json` for every contract at once. Run options print in full at the program's root, by name below it. Help counts the commands that are unavailable, and `--help --verbose` lists them with the reason.

## Chain commands

`--next` runs several commands in one process, in order, the first failure stopping the rest. Here `push` and `deploy` ask for confirmation unless given `--yes`:

```sh
node cli.ts push theme --yes --next deploy app --yes --next greet Ada --quiet
```

A flag applies only to the command it follows, never past `--next`, so each command needing `--yes` takes its own. The flags `--help` names as run options, as `--quiet`, apply to the whole line, wherever they stand.

A command declared with `forwardingCommand` never chains: it receives every argument after its name as given, `--next` included.

## Say what is happening

```ts
// uploadPhotos.ts
import { getReporter } from "@auaust/extendo";

export async function uploadPhotos(
  photos: readonly string[],
  upload: (photo: string) => Promise<string>,
): Promise<void> {
  const reporter = getReporter();
  const { length: total } = photos;

  for (const [settled, photo] of photos.entries()) {
    reporter.progress?.("Uploading photos", { settled, total });

    const address = await upload(photo);

    reporter.info("uploaded", { subject: photo, detail: address });
  }

  reporter.complete(`${total} photos uploaded`);
}
```

A line's facts go beside its text: `subject`, what it is about, `detail`, what qualifies it, `source`, the file or option at fault, and `fix`, what resolves the problem. Each printer lays them out: a person reads the subject coloured, the text, then the detail dimmed; an agent reads the same words plain; JSON holds each as its own field. An older copy of the library running the command prints the text without `subject` and `detail`. `getReporter()` gives the current run's reporter, `getRunContext()` the rest of its context.

`progress` states what the run is doing now, each call replacing the last. By default, a person at a terminal sees it as one line updated in place, with its count and running time, erased by the next report, as the next chained command starts and as the run ends; an agent, a pipe and JSON get none. `--verbose` prints each new text as a line instead, beside what `info` reports: the details of each item. An older copy of the library may run a command and lack `progress`, hence `?.`.

Call `progress?.(null)` before a question, or before running a program that writes to the terminal: the line refreshes each second and would write over them.

## Clean up

```ts
// buildSite.ts
import { mkdtemp, rm } from "node:fs/promises";

import { defer, getReporter } from "@auaust/extendo";

export async function buildSite(): Promise<void> {
  const directory = await mkdtemp("site-");

  defer(async () => {
    await rm(directory, { recursive: true });

    getReporter().info(`Removed ${directory}`);
  });
}
```

A run awaits what an action or extension defers before it ends, the last deferred first: on success, on failure and on a first SIGINT, SIGTERM or SIGHUP, which does not wait for the action. A second signal ends the process at once, unless it follows within 100 ms, as the copy `pnpm` or `npm` sends does. The run's `signal` is aborted by then, so give a cleanup's own work another one. `await using lock = defer(release)` runs it as its scope ends instead.

## Extend it

A run given no extensions uses `defaultExtensions`, from `/extensions`: help, the navigator, chaining, verbosity, output choice and timings. Name your own to drop, replace or add some:

```ts
// extended.ts
import { extension, option, runProgram } from "@auaust/extendo";
import { defaultExtensions } from "@auaust/extendo/extensions";
import { lineEntry } from "@auaust/extendo/reports";
import { version } from "@auaust/extendo/version";

import { demo } from "./program.ts";

const outcome = extension({
  name: "outcome",
  options: option({
    name: "outcome",
    type: "boolean",
    description: "print how the run ended",
  }),
  wrap: {
    options: ["outcome"],
    engine({ failed, print }) {
      print(lineEntry(failed ? "failed" : "passed"), "log");
    },
  },
});

await runProgram(demo, {
  extensions: [...defaultExtensions, version("1.2.0"), outcome],
});
```

An extension splits a run into several, sets its verbosity or scenario, finds what to run when no command is given, answers instead of the command, or reports once it ends. Give its `engine` as a function importing it to load it only once triggered.

The navigator opens when a person at a terminal reaches a group without naming a command: it lists and searches the commands, shows the contract of the one chosen, asks for its arguments and options, then runs it or prints its command line. For an agent, CI, a pipe or another `--output`, such a run prints help and fails. Leave `navigator` out of the extensions to have it do so for everyone.

Whatever loads lazily takes a module by its default export: a loader selects any other export by name, as `greet` does above.

## Test it

```ts
// greet.test.ts
import { expect, test } from "vitest";

import { captureProgram } from "@auaust/extendo/testing";

import { demo } from "./program.ts";

test("greets", async () => {
  const {
    output,
    exitCode,
    failure,
  } = await captureProgram(demo, ["greet", "Ada"]);

  expect(output).toBe("Hello Ada\n");
  expect(exitCode).toBe(0);
  expect(failure).toBeUndefined();
});
```

A failing run resolves too: check `failure` or `exitCode`. `captureAction` runs one action within a run context. Neither depends on a test runner.

A mistake in a declaration shows only once a run reaches its command. One line finds them all, in every command, without running an action:

```ts
// program.test.ts
import { test } from "vitest";

import { checkProgram } from "@auaust/extendo/testing";

import { demo } from "./program.ts";

test("declares every command soundly", () => checkProgram(demo));
```

It rejects with one error naming each mistaken command by its full path: a declaration failing to load, a conflict naming no option, an option or a command declared twice, an argument no value can reach. Give the `extensions` your program runs with when they are not the default ones. It resolves with the commands `unavailable` in this environment, each with its `path` and `reason`, their declarations not loaded.

## Lint it

The ESLint plugin reports what a program declares wrongly. ESLint 10 is an optional peer dependency, needed only to lint:

```js
// eslint.config.js
import extendo from "@auaust/extendo/eslint";

export default [
  {
    files: ["**/*.js"],
    plugins: {
      extendo,
    },
    rules: {
      ...extendo.configs.recommended.rules,
      ...extendo.configs.preferences.rules,
    },
  },
];
```

TypeScript files need a parser reading them, as `@typescript-eslint/parser`. A project on `@auaust/engrenage` lists `@auaust/extendo` among its `extensions` instead.

| Rule                             | Pack          | Reports                                                                                                                                        |
| -------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `extendo/no-eager-action`        | `recommended` | An action importing nothing dynamically that uses a value its file imports statically from outside extendo                                     |
| `extendo/require-description`    | `recommended` | A command, option or argument declared without a description, unless a spread or a computed key may give it                                    |
| `extendo/no-unusable-parameter`  | `recommended` | An argument after a variadic one, a required one after an optional one, or a conflict with a name no option can have, as `--quiet` for `quiet` |
| `extendo/max-description-length` | `preferences` | A description longer than 120 characters, or than the number given as the rule's option                                                        |
| `extendo/description-style`      | `preferences` | A command's description that does not start with a capital and end as a sentence, or an option's or argument's ending with a period            |

They judge only calls of the declarers imported from extendo, never those of a function wrapping them, and only what these calls write: a conflict naming a well-formed but undeclared option goes unreported, as an extension of the run may declare it; `checkProgram` finds it.

Help is the list a reader chooses a command from, so a description says in 120 characters what tells it from the others. What does not fit goes in the command's `annotations`, as `helpNotes`: `consider`, when to use the command, prints wherever help lists it, `after` only beside its whole contract, so at the command or its group:

```ts
// publish.ts
import { command } from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";

export const publish = command({
  name: "publish",
  description: "Publish the site.",
  annotations: [
    helpNotes({ after: "Fails when the site has uncommitted changes." }),
  ],
  async action() {
    const { publishSite } = await import("./publishSite.ts");

    return publishSite;
  },
});
```

## Run other programs

```ts
// tag.ts
import { createExecutable } from "@auaust/extendo/executables";

const git = createExecutable("git");

export async function findTag(name: string): Promise<string | undefined> {
  const {
    exitCode,
    stdout,
  } = await git(["rev-parse", "--verify", "--quiet", name], {
    passing: [0, 1],
  });

  return exitCode === 0 ? stdout.trim() : undefined;
}
```

An exit code outside `passing`, `[0]` by default, throws an `ExecutableError`, whose `reason` tells whether the program was `unstarted`, `killed` or `exited`. In a test, answer for every program instead of starting it:

```ts
// tag.test.ts
import { expect, test } from "vitest";

import { fakeExecutables } from "@auaust/extendo/testing";

import { findTag } from "./tag.ts";

test("finds no missing tag", async () => {
  const tag = await fakeExecutables(
    ({ command }) => (command === "git" ? { exitCode: 1 } : undefined),
    () => findTag("v1"),
  );

  expect(tag).toBeUndefined();
});
```

A program left without an answer fails the test. `attach` is not called: an answer may call it, with a child of its own.

An answer may also run the real program, whose result or failure reaches the tested code:

```ts
import { createExecutable } from "@auaust/extendo/executables";

await fakeExecutables(
  ({ command, args, options }) => createExecutable(command)(args, options),
  () => findTag("v1"),
);
```

## Entries

| Entry                                                                            | Holds                                                                |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `@auaust/extendo`                                                                | The declarers, run context access and `runProgram` with its defaults |
| `/engine`                                                                        | The run engine alone, whose `runProgram` takes its output            |
| `/extensions`                                                                    | `defaultExtensions`                                                  |
| `/launch`                                                                        | `launch`, for executables                                            |
| `/help`, `/navigator`, `/version`, `/chain`, `/verbosity`, `/output`, `/timings` | One extension each                                                   |
| `/reports`                                                                       | Reporters, report entries, styled text and the dense printer         |
| `/scenarios`                                                                     | `scenarioOutput` and the default scenarios: `agent`, `human`, `json` |
| `/discovery`                                                                     | Programs found in directories                                        |
| `/executables`                                                                   | `createExecutable`, running other programs                           |
| `/testing`                                                                       | Captured runs, answers for the programs they run, and `checkProgram` |
| `/eslint`                                                                        | The ESLint plugin, and the type `Rules` of its rules                 |
| `/agents`                                                                        | What `@auaust/metalbrain` reads: the guide `cli`, for agents         |
