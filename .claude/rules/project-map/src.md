---
paths:
  - src/**
---

# Project map: src

```
src/  executables < entries < reports < scenarios < declarations < engine < extensions < discovery < defaults < launch < testing < eslint < agents  The published library, within the Compass.  (global roles: *.d.ts *.config.ts .config/*.ts tsconfig.json tsconfig.*.json constants.ts)
├─ agents*  State the instructions the package contributes to the agents of a project listing it.
├─ declarations  What a program is declared with and its actions read: the declarers, the contracts they state, usage errors and the context of the current run.
├─ defaults  Run programs with default output and extensions.
├─ discovery*  Find the programs in directories the caller names and mount them as commands.
├─ engine*  Run a program: resolve its arguments to an invocation, execute it within its run context, and report its usage errors and failures.
├─ entries  The entries a report is made of: their types, the constructors building them and the styled text and durations they hold.
├─ eslint*{parts/{core}}  Extendo's ESLint plugin: the packs and rule types assembled from isolated parts, the core's and one per extension.
│  └─ parts/  [isolated]  [domains]  The rules on what each part of extendo is used for, each part's its own.
│     └─ core  The rules on declarations: commands, options and arguments.
├─ executables*  Run other programs.
├─ extensions*{chain* help* navigator* output* timings* verbosity* version*}  Provide the extensions a program's runs may use, each replaceable.
│  ├─ chain*  Run several invocations in one process, --next separating them.
│  ├─ help*  Print the contract of a program's commands, on --help, through the help command and at a group given no command.
│  ├─ navigator*  Let a person at a terminal find, fill in and run a command, from a group given no command.
│  ├─ output*  Choose the scenario a run prints for, on --output.
│  ├─ timings*  Print how long a run's phases took, on --timings and at debug verbosity.
│  ├─ verbosity*  Set a run's verbosity, on --silent, --quiet, --verbose and --debug.
│  └─ version*  Print a program's version on --version.
├─ launch*  Launch a program from its executable: enable Node's module compile cache, then load the program and the run engine, so the cache covers them, and run it on the copy of the library a project resolves where the program asks for it.
├─ reports*  Report typed messages to the handler the running program chooses, showing only those the run's verbosity allows.
├─ scenarios*  Resolve the output scenario a run prints for, from a flag or the program's ordered detectors, and load the printer bound to it.
└─ testing*  Run a program or one command in a test and hand back its reports and outcome, answering for the programs it runs, and check a program's declarations.
```
