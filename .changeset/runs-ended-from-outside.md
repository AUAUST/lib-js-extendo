---
"@auaust/extendo": patch
---

- Fix a run waiting on something that never settles, such as a lost promise in an action, an option source or a cleanup, passing for a success: it fails naming what never settled, runs its cleanups and exits 1
- Fix an error thrown outside the awaited action, by a timer or an unhandled rejection, bypassing the run: its signal aborts, its cleanups run and the failure is reported in the chosen output, exit code 1; a program's own `uncaughtException` handler meets the run's while it lasts
- Fix a command source whose `find` fails being reported as an unknown command alone: the error states why, as it does when `find` answers another name or no command
- Add `failure` to the `unresolved` result of a program inspector's `find`, which its `reject` accepts
