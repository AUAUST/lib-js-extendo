---
paths:
  - src/**
---

# Project map: src

```
src/  entries < reports < scenarios < core < extensions < discovery < defaults < launch < testing  The published library, within the Compass.  (global roles: *.d.ts *.config.ts constants.ts)
├─ core*  Define commands and command groups, create programs from them and run those programs with their run context, run options and error output.
├─ defaults  Run programs with default output and extensions.
├─ discovery*  Find the programs in directories the caller names and mount them as commands.
├─ entries  The entries a report is made of: their types, the constructors building them and the styled text and durations they hold.
├─ extensions{chain* help* output* timings* verbosity* version*}  Provide the extensions a program's runs may use, each replaceable.
│  ├─ chain*  Run several invocations in one process, --next separating them.
│  ├─ help*  Print the contract of a program's commands, on --help, through the help command and at a group given no command.
│  ├─ output*  Choose the scenario a run prints for, on --output.
│  ├─ timings*  Print how long a run's phases took, on --timings and at debug verbosity.
│  ├─ verbosity*  Set a run's verbosity, on --silent, --quiet, --verbose and --debug.
│  └─ version*  Print a program's version on --version.
├─ launch*  Launch a program from its executable: enable Node's module compile cache, then load the program and the run engine, so the cache covers them.
├─ reports*  Report typed messages to the handler the running program chooses, showing only those the run's verbosity allows.
├─ scenarios*  Resolve the output scenario a run prints for, from a flag or the program's ordered detectors, and load the printer bound to it.
└─ testing*  Run a program or one command in a test and hand back its reports and outcome.
```
