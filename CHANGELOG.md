# @auaust/extendo

## 0.3.2

### Patch Changes

- Add the guide `cli` on creating a command-line program, printed by `pnpm metalbrain guide cli` in a project listing `@auaust/extendo` among its `extensions`, from `@auaust/metalbrain` 0.7.0 on (b4becafd5)
- Add to `package.json` when the package helps, which the `@auaust/metalbrain` release following 0.8.1 lists in `pnpm metalbrain guide` of every project it is installed in (f812e50a7)
- Fix options given after a command's name being reported as unknown when an unknown option stands before that name: only the misplaced one is reported (0b71749f6)
- Fix a short option written `-s=value` keeping the equals sign in its value (0b71749f6)
- Change the error on a boolean option given a value, as in `--check=x`, to say that it takes none, instead of calling it unknown (0b71749f6)
- Add to usage errors the suggestion of a name whose neighbouring characters were swapped, as `map` for `mpa` (0b71749f6)
- Fix the debug variable of a program named with a leading digit, which no shell could set: `7zip` reads `_7ZIP_DEBUG` (0b71749f6)
- Fix `--output json` leaving out the `tag` of a tree's nodes (0b71749f6)
- Fix Chinese and Japanese text running past the terminal's width: lines break between its characters, punctuation kept in place (0b71749f6)
- Fix the navigator losing a value typed among several when stepping back to it (0b71749f6)

## 0.3.1

### Patch Changes

- Add the licenses of the bundled packages, in `dist/THIRD-PARTY-NOTICES.txt` (c3b55af83)
- Change `--help` for a person to print the `after` of `helpNotes` under a `notes` heading, after the commands, instead of below the last option (064171f6b)
- Add the `navigator` extension, from `@auaust/extendo/navigator` and among `defaultExtensions`: a person at a terminal reaching a group without naming a command lists and searches its commands, reads the contract of the one chosen, fills in its arguments and options under the command line they make, what the highlighted choice changes in it marked, then runs it or prints its command line (40de82341)
- Change a run given no command at a group, with `defaultExtensions` at a person's terminal, to open the navigator instead of failing with help; for an agent, CI, a pipe or another `--output` it fails as before (40de82341)
- Add `redirect` to `extension`: it answers a run given no command with the arguments to run instead, or ends it (40de82341)
- Add the optional `detect` to `Output`, the scenario the environment calls for (40de82341)
- Add `project` to what `launch` loads: the copy of `@auaust/extendo` the project in `directory` resolves runs the commands `runs` chooses, or every one, supplying the engine and the default output and extensions, unless it is missing or older than the program's (e6508c0db)
- Add to `extensions`, wherever a program runs, is captured or is checked, a function composing the default extensions: `(defaults) => [...defaults, version("1.2.3")]` (e6508c0db)
- Change the protocol version to promise that a copy runs programs declared with any older copy of its version from 0.3.0 on, a release breaking that raising it (e6508c0db)

## 0.3.0

### Minor Changes

- Change! a function among `subcommands`, a command source's `commands` or an extension's `commands` to load a list of commands or a command source: one loading a single command no longer type-checks (9121f2c17)
  - Migrate: replace each function loading one command with a `commandMount` stating its name, its aliases and its origin; type a list of sources given as `Source<CommandEntry | CommandSource>` as `SubcommandSource`.
- Add the type `SubcommandSource`, what `subcommands` takes (9121f2c17)

### Patch Changes

- Add `checkProgram` to `@auaust/extendo/testing`: awaiting it in a test loads every declaration of a program, runs no action, and rejects with every mistake a run would meet only once it reaches the command; it resolves with the commands unavailable in this environment (ac7a002fa)
- Add the ESLint plugin `@auaust/extendo/eslint` for ESLint 10, an optional peer dependency, whose `recommended` pack reports actions loading their code with their declaration and commands, options and arguments without a description, arguments no value can reach and conflicts with a name no option can have, and whose `preferences` pack holds descriptions to 120 characters, commands to sentences and their parameters to fragments; a project on engrenage runs it by listing `@auaust/extendo` among its `extensions` (1b72bbae1)
- Fix help joining the lines of `helpNotes` into one for an agent: lines, blank lines and lists print as written (f6dfba13f)
- Fix the trees printed for a person, help included, dropping the spaces a line of text starts with: nested lists keep their indentation (f6dfba13f)
- Fix the `after` text of `helpNotes` never printing on a forwarding command (f6dfba13f)
- Fix help stating an option conflict only on the option declaring it: it shows on both, so stating it on one suffices (f6dfba13f)
- Change help at a group to print the whole contract of the group and its direct subcommands only, deeper commands in overview: usage, description and when to consider them. JSON help still holds every contract (fa3c51a9b)
- Change agents' help below the program's root to name the run options after the contract asked for, their own contract staying at the root (fa3c51a9b)
- Add to help the count of unavailable commands, in JSON as `unavailable`, with the call listing them (fa3c51a9b)

## 0.2.3

### Patch Changes

- Fix a forwarding command, the program's root included, being refused when its arguments hold `--next`: it receives them all as given (333d95d15)

## 0.2.2

### Patch Changes

- Change startup to load slightly less code, and to stop compiling text patterns no run uses (e6ed20ba7)

## 0.2.1

### Patch Changes

- Change help, the description of `--next` included, to state which flags apply to one command and which to the whole run (f24b338f5)
- Change the error for an unknown option given before a command's name to say that a command's option goes after that command (f24b338f5)

## 0.2.0

### Minor Changes

- Change startup to load less, taking a sixth to a quarter off what a run adds to Node's own start (7dfb47d0c)
- Change `ScenarioDetector` to allow a promise of the scenario it names (7dfb47d0c)
- Change! The first of `defaultDetectors` returns a promise, loading std-env only for a terminal (7dfb47d0c)
  - Migrate: Await what a detector of `defaultDetectors` returns when calling it yourself.
- Change! commands to fail when a required argument follows an optional one, or any follows a variadic one, naming the command (c74a0f4a5)
  - Migrate: make each argument after an optional one optional, and declare a variadic argument last.
- Change! `option`, `command`, `commandMount` and `forwardingCommand` to throw on a name, alias, short flag or type no argument could match, and `option` on one conflicting with itself (c74a0f4a5)
  - Migrate: declare names without leading dashes, option names also without spaces or `=`, and short flags as one character.
- Fix a reporter given an error printing an empty line, and given `undefined` failing on an operator: it throws an error naming what it was given, an error kept as the cause (c74a0f4a5)
- Fix a program whose working directory is missing being reported as missing itself: the cause of the `ExecutableError` names the directory (c74a0f4a5)
- Change! `tableEntry` to throw on a row holding more cells than columns, naming the row, where printing it failed on "Invalid count value" (851471447)
  - Migrate: declare one column per cell of the longest row.
- Change! `fakeExecutables` to fail on an answer of the wrong shape, such as a text, an error or bytes as output, naming the program, where most passed for a success (851471447)
  - Migrate: answer an object holding an integer `exitCode` and text for `stdout` and `stderr`; state a program that did not start as `unstarted`.
- Fix a table past about 120,000 rows failing on "Maximum call stack size exceeded", and a line break in a cell breaking the table's lines: it prints as a space (851471447)
- Fix `directorySource` and `listPrograms` given `directories` or `entry` of the wrong shape failing on an internal error, or finding nothing: the error names the setting (851471447)
- Fix an interrupted run ending before the executable that `directorySource` runs has cleaned up (851471447)
- Fix an extension's option conflicting with `--next` being accepted in a chain (851471447)
- Change! the verbosity levels to carry the names of the flags setting them: `important` is now `quiet` and `info` is now `verbose` (d0e085576)
  - Migrate: replace the levels `"important"` with `"quiet"` and `"info"` with `"verbose"` wherever a `Verbosity` is given or compared, such as `captureProgram`'s `verbosity` or `setVerbosity`; the reporter method `info` keeps its name.

### Patch Changes

- Fix the run options given being ignored when a command fails to load: `--silent` prints nothing, `--output json` prints JSON and `--timings` prints the timings there too (8a47e34ff)
- Fix a wrongly shaped `fakeExecutables` answer passing unnoticed when the tested code catches its error (8a47e34ff)
- Fix a command whose name starts with a dash failing to load without naming its file, as a subdirectory of `directorySource` may (8a47e34ff)
- Fix a table cell holding a long run of spaces taking seconds to print (8a47e34ff)
- Fix the misleading crash of a program whose root is no command, or of a run given an extension that is none: the error names the mistake (e9b7692c3)
- Change a run to write its phases to Node's performance timeline only when `--timings`, debug verbosity or another extension reporting on the run reads them (e9b7692c3)
- Add `defer(cleanup)`, for actions and extensions: the run awaits `cleanup` before it ends, on success, failure and a first SIGINT, SIGTERM or SIGHUP, and `await using` runs it earlier; it fails under an older copy of the package unable to defer (a4ee05125)
- Change a run ended by a first SIGINT, SIGTERM or SIGHUP to end its printer's output before the process dies by that signal; a second signal ends the process at once, unless it is the copy a launcher such as `pnpm` sends (a4ee05125)
- Fix a run crashing on its next report once its terminal closes (a4ee05125)
- Fix a failure without a message, such as a refused connection, being reported as an empty line: state the errors it gathers, else its name (a0cbd6bc8)
- Fix a failure being lost when the command's `describe` or the run's `explain` throws: report both (a0cbd6bc8)
- Fix the misleading error of a command whose `parse` returns no list (a0cbd6bc8)
- Fix a cleanup deferred once the run has ended being dropped in silence: `defer` throws (a0cbd6bc8)
- Fix invalid JSON printed for data JSON has no form for: print `null` (a0cbd6bc8)
- Fix a failure being lost when a signal interrupts the cleanups that follow it: the run reports it before ending (49cc0b6f3)
- Add `subject` and `detail` to the data every reporter method and `lineEntry` take with a text: `reporter.log("removed", { subject, detail })` prints the subject as an identifier, the text, then the detail muted, plain for an agent, and each as its own field in JSON; an older copy of the package running the command prints the text alone, as does a printer of your own reading only a line's `text` until it reads them too (59ace33f7)
- Add `getReporter()`, giving the current run's reporter (59ace33f7)
- Fix a run leaving its printer's output open when its failure handler throws (87bfe632b)
- Add the reporter method `progress(text, { settled, total })`, stating what a run is doing now: a person at a terminal sees it by default as one line updated in place with its count and running time, erased by the next report, by `progress(null)`, as the next chained command starts and as the run ends, on a second signal too; `--verbose` prints each new text as a line in every scenario; it is optional, so call it as `progress?.()`: under an older copy of the package it shows nothing (0284e271d)
- Add an optional `status` method to `Printer`, which receives the current progress at the default verbosity; a printer without it shows none there, and any printer receives `progress` entries under `--verbose` (0284e271d)
- Add `progress` to `ReportKind` and to the kinds of `ReportEntry`: a map or switch typed to cover every one needs it, while a printer or reporter double needs no change (0284e271d)
- Add `progressEntry` (0284e271d)
- Fix a shadowable source listing one command name twice, around another source it nests, dropping the second silently: listing the group now fails naming the source, as for any other repeated name (4ad46e44e)
- Fix a run waiting on something that never settles, such as a lost promise in an action, an option source or a cleanup, passing for a success: it fails naming what never settled, runs its cleanups and exits 1 (87e7c4125)
- Fix an error thrown outside the awaited action, by a timer or an unhandled rejection, bypassing the run: its signal aborts, its cleanups run and the failure is reported in the chosen output, exit code 1; a program's own `uncaughtException` handler meets the run's while it lasts (87e7c4125)
- Fix a command source whose `find` fails being reported as an unknown command alone: the error states why, as it does when `find` answers another name or no command (87e7c4125)
- Add `failure` to the `unresolved` result of a program inspector's `find`, which its `reject` accepts (87e7c4125)
- Fix the run options given after an unknown command being ignored: `--silent` prints nothing and `--output json` prints JSON there too (c40ba60b9)
- Fix tables, fields and wrapping out of line around text wider or narrower than its character count: CJK, decomposed Hangul included, emoji, escape sequences and the times shown to a person (4cadb4fbd)
- Fix text wrapped to one word a line in a terminal stating no size (4cadb4fbd)
- Fix an extension failing to load, compose, split or set the run being reported without the run options given, as `--silent` and `--output` (4cadb4fbd)
- Fix an extension failing to set or report on a run keeping those after it from doing so (4cadb4fbd)
- Fix a second, misleading error after a value given as an extension that is none (4cadb4fbd)

## 0.1.0

### Minor Changes

- Change! two options sharing a short flag, an extension's included, to fail the run naming both declarers, as two sharing a name do (c2a1a58aa)
  - Migrate: give each option its own `short`: `-h` belongs to the `help` extension and `-V` to `version` where your program adds it.
- Change! two options of one command, or two of extensions, whose names give one key, as `foo-bar` and `fooBar` do, to fail the run naming both, no longer losing one value (c2a1a58aa)
  - Migrate: rename one of the two options, and read its value by its new key.
- Change! a command's option whose `conflicts` names an option neither the command nor an extension of the run has to fail the run naming both (c2a1a58aa)
  - Migrate: correct the name or remove it from `conflicts`; where it names an extension's option, such as `quiet`, add that extension to your program.
- Change! a command's option and an extension's, one naming the other in its `conflicts`, to fail the run when both are given, in any order or chained invocation, `next` included (c2a1a58aa)
  - Migrate: where your program accepts both together, remove the name from `conflicts`.
- Change! a run aborted before its action starts to call no action, one declared inline included, and to end with exit code 130 (c2a1a58aa)
  - Migrate: where a test passes an already aborted signal to reach an action, abort from inside the action instead.
- Change! an executable `directorySource` found that cannot start to fail with an `ExecutableError`, no longer Node's own error (c2a1a58aa)
  - Migrate: where you read the `code` of that error, read it from the error's `cause`.
- Add `commandOptions` to a resolved invocation: the command's own options that were given (c2a1a58aa)
- Add styled text to what a command's `describe` returns: spans built with `styled` print styled, and a string prints as before; a copy of the package before `0.1.0` running the command prints them as `[object Object]` (8c1f31c3a)
- Change! what a `FailureDescriber` returns from `string` to `ReportText` (8c1f31c3a)
  - Migrate: where you call one yourself, read its result with `readReportText` from `@auaust/extendo/reports`.
- Add a rule for programs an older copy of the package may run: a member added since `0.1.0` is optional on `RunContext` and what it holds, so check it before using it (8c1f31c3a)
- Fix a report entry of a kind only a newer copy of the package knows printing `undefined`: its text prints, in every scenario, and a text style only a newer copy knows prints unstyled (8c1f31c3a)
- Remove! `ReportingContext` from `/reports` (8c1f31c3a)
  - Migrate: declare `{ readonly reporter: Reporter }` where you used it, importing `Reporter` from `@auaust/extendo/reports`.

### Patch Changes

- Add `createExecutable`, from the new `/executables` entry, to run other programs: a call resolves to the exit code and captured output, or throws an `ExecutableError` holding the output and why it failed: the exit code, the signal that killed the program, or what kept it from starting (9feacd60c)
- Add `fakeExecutables` to `/testing`, answering for the programs a test's code runs without starting them, unless an answer runs the real one (9feacd60c)

## 0.0.1

### Patch Changes

- Add `command`, `argument`, `option` and `program({ root })` from `@auaust/extendo`, an action's parameters typed by what its command declares: each argument's value, then the options' values keyed in camelCase (d182cdc87)
- Add actions as functions called with those parameters, which do the work or return the function doing it, as `action: () => import("./greet.ts")` does with a default export (d182cdc87)
- Add lazy declarations: `description`, `choices`, `arguments`, `options` and `subcommands` take values, promises or functions loading them, called with the command's path except for `subcommands`, as in `options: async (path: CommandPath) => [option({ … })]` (d182cdc87)
- Add one rule for every lazily loaded module: its default export is the value, and a loader selects any other export by name, as in `const { greet } = await import("./greet.ts"); return greet;` (d182cdc87)
- Add `parse` on commands, mapping the declared values, then an invocation holding the command's `path`, to the action's parameters (d182cdc87)
- Add `commandMount({ name, origin, load })`, loading a command only once it is named or listed, with `check` giving the reason it is unavailable (d182cdc87)
- Add `commandSource({ commands, shadowable, label, find })`, listed directly in `subcommands`, its `commands` lazy too and `find` answering for one name without listing the others (d182cdc87)
- Add `forwardingCommand`, whose action receives every argument after its name, `--help` included, as one `readonly string[]` (d182cdc87)
- Add `getRunContext()` and `findRunContext()` from `@auaust/extendo`, giving an action the run's `signal`, `reporter` and `run`, whose `run.read(slot)` holds one value per run; copies of the package in one process share them (d182cdc87)
- Add `launch` from `/launch` for executables: `await launch(async () => ({ program, ...settings }))` turns on Node's compile cache and runs the program on the process's arguments (d182cdc87)
- Add `runProgram(program, { argv, signal, output, extensions, onError, resolveDebug, explain })` from `@auaust/extendo`, every setting optional and `argv` shaped as `process.argv`; output and extensions belong to the run, never to the program (d182cdc87)
- Add exit codes: 1 for a failed run, set before `onError` runs, which may override it, and 130 for a run its `signal` setting aborts (d182cdc87)
- Add `CommandUsageError`, thrown for a misuse of a command and printed as its message alone; any other failure prints its causes, and its stack at debug verbosity or with `<PROGRAM>_DEBUG=1`, each character of the upper-cased name outside `A-Z`, `0-9` and `_` turned into `_` (d182cdc87)
- Add `describe` on commands, wording the failures of the command and those below it: a string replaces a failure's message, `undefined` keeps it and `null` leaves a cause out (d182cdc87)
- Add `extension`, giving a run options, commands and engines that split it, set its verbosity or scenario, answer in the command's place or report once it ends, and `annotation`, declaring what commands state for an extension in `annotations` (d182cdc87)
- Add `defaultExtensions` from `/extensions`, which a run given no `extensions` uses: `verbosity`, `output`, `timings`, `help` and `chain`, each also exported by the entry of its name (d182cdc87)
- Add `help` from `/help`: `--help`, a `help` command on root groups and `--plumbing`, with `annotations: [helpNotes({ consider, plumbing, after })]` on a command or mount stating when to consider it, that it serves other programs and the text closing its help (d182cdc87)
- Add `version` from `/version`, answering `--version` and `-V` in a run listing it: `extensions: [...defaultExtensions, version("1.2.0")]` (d182cdc87)
- Add `chain` from `/chain`, running invocations separated by `--next` in one process, with `annotations: [chainNotes({ chainable: false })]` keeping a command and those below it out of chains (d182cdc87)
- Add `--silent`, `--quiet`, `--verbose` and `--debug` from `/verbosity`, `--output <scenario>` from `/output` and `--timings` from `/timings` (d182cdc87)
- Add output scenarios from `/scenarios`: `agent` prints dense text, `human` rich text and `json` one JSON line per entry, picked by `--output`, a command's `scenario` or detection (d182cdc87)
- Add `scenarioOutput({ scenarios, detectors })` from `/scenarios`, given as a run's `output` to print for other scenarios, extending `defaultScenarios` and `defaultDetectors`, and `detectPrinter` for reports outside a run (d182cdc87)
- Add report entries from `/reports`: `lineEntry`, `titleEntry`, `listEntry`, `tableEntry`, `treeEntry`, `dataEntry`, `stackEntry`, `completionEntry` and `styled` text, printed by the `log`, `info`, `warn`, `error`, `debug` and `complete` methods of a `Reporter` (d182cdc87)
- Add `createReporter`, `createConsoleReporter`, `filterReports`, `densePrinter`, `renderDenseEntry`, `readReportText` and `formatDuration` from `/reports` for output outside a run, durations reading `420ms`, `3.20s` or `1m04s` (d182cdc87)
- Add `directorySource({ directories, entry, executable, shadowable, annotations, label })` from `/discovery`, a source mounting each subdirectory's program, and `listPrograms`, listing them without loading any (d182cdc87)
- Add `captureProgram(program, args, settings)` and `captureAction(action, args, settings)` from `/testing`, resolving to the run's `reports`, `output`, `exitCode` and `failure`, the value thrown, under any test runner; `verbosity` sets which reports are captured (d182cdc87)
- Add `/engine`, the run engine alone: a `runProgram` requiring its `output` and adding no extension, `resolveInvocation`, and the usage and failure helpers a replacement extension needs (d182cdc87)
