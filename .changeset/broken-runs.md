---
"@auaust/extendo": patch
---

- Fix the run options given being ignored when a command fails to load: `--silent` prints nothing, `--output json` prints JSON and `--timings` prints the timings there too
- Fix a wrongly shaped `fakeExecutables` answer passing unnoticed when the tested code catches its error
- Fix a command whose name starts with a dash failing to load without naming its file, as a subdirectory of `directorySource` may
- Fix a table cell holding a long run of spaces taking seconds to print
