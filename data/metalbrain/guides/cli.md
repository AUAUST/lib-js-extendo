Each part's API is in `node_modules/@auaust/extendo/README.md`; this guide weighs the parts against each other.

## Split

One form, whatever the program's size:

| Module                         | Does                                                       |
| ------------------------------ | ---------------------------------------------------------- |
| Executable                     | Calls `launch`, importing the declaring module dynamically |
| Declaring module               | States commands, options and mounts                        |
| Action module, one per command | Default-exports the function the command runs              |

```ts
// declaring module
action() {
  return import("./actions/report.ts");
}

// actions/report.ts
import { loadConfig } from "#config";
import { reportOpen } from "#reports";

export default async function (folder: string): Promise<void> {
  await reportOpen(folder, await loadConfig());
}
```

- Give a command an action module even where a domain's function already fits it, the module then only calling that function.
- The action module fetches what it depends on itself, as `loadConfig()` above. Only a program that several hosts run with different dependencies is built by a factory, which takes a function loading them: loaded beforehand, they cost every run, help included.
- Import the action module dynamically, never a domain's index: a bundler can keep everything the index exports, where it keeps only what a static import names.

## Keep the start light

Every run loading a declaring module, `--help` and mistyped ones included, pays for all it imports statically, wherever the value goes: a description, `choices`, a shared option's factory. One description helper reaching a heavy index made a one-command program load 1,473 modules in 1.3 s; ten commands importing only light modules load 43.

- **A value a declaration needs.** Import it from a constants module, or from a domain whose index is light. When a heavy domain owns it, move it to such a domain rather than import past the index.
- **A value only heavy code can compute.** Give `description`, `choices`, `options` or `arguments` a function loading it. A description's then runs for help only; the others also run for that command and each one below it.
- **Help.** It loads every command below the one asked about, at any depth, mounts and function sources included, and runs all those functions: configuration read there is paid on each help.
- **Mounts.** `commandMount` saves loading the module that declares its command when another command runs, and nothing of what the root imports. Use it when that module is costly or the commands are many; otherwise declare commands directly.
- **Function sources.** Use one only for names unknown before the run.

Measure after adding an import to a declaring module, on a second run, the first filling the compile cache:

```sh
<program> --help --timings
```

| Phase            | Times loading                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------- |
| `startup`        | Node and static imports                                                                                 |
| `source loading` | Mounts and function sources read to find the command asked about, a hosted program's included           |
| `layer loading`  | Functions giving `choices`, `options` or `arguments` to that command or one above it, the root included |
| `execution`      | Functions giving descriptions; every mount, source and function below that command                      |

Together they take under 100 ms for a light program; a leak adds more than that to its phase. To find it, time each import the phase covers alone:

```sh
node --input-type=module -e 'console.time("load"); await import("#reports"); console.timeEnd("load")'
```

## End a run

| The run                                         | Do                                                                                              |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Failed                                          | Throw                                                                                           |
| Was misused, in a way declarations cannot state | Throw `CommandUsageError`, from the action module or `parse`; domain code throws its own errors |
| Worked, and reported findings that must fail it | Set `process.exitCode = 1` after reporting them                                                 |
| Had its prompt cancelled                        | Set `process.exitCode = 130` and return                                                         |

Either exit code also stops the commands chained after it by `--next`. Never call `process.exit`: it skips the cleanup given to `defer`. What an action's function returns, `false` or a code included, is ignored.

## Report

Print results with `getReporter().log`, and facts in its fields (`subject`, `detail`, `source`, `fix`) rather than joined into the text. `console` and `process.stdout` bypass the format `--output` chose.

## Extensions

To add to the default extensions, pass `extensions: (defaults) => [...defaults, added]`; a list replaces them, dropping help.

## Test

Give each program one test calling `checkProgram`, with the `extensions` it runs with: a mistaken declaration otherwise shows only when a run reaches it.
