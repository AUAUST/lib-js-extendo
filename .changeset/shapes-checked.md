---
"@auaust/extendo": minor
---

- Change! `tableEntry` to throw on a row holding more cells than columns, naming the row, where printing it failed on "Invalid count value"
  Migrate: declare one column per cell of the longest row.
- Change! `fakeExecutables` to fail on an answer of the wrong shape, such as a text, an error or bytes as output, naming the program, where most passed for a success
  Migrate: answer an object holding an integer `exitCode` and text for `stdout` and `stderr`; state a program that did not start as `unstarted`.
- Fix a table past about 120,000 rows failing on "Maximum call stack size exceeded", and a line break in a cell breaking the table's lines: it prints as a space
- Fix `directorySource` and `listPrograms` given `directories` or `entry` of the wrong shape failing on an internal error, or finding nothing: the error names the setting
- Fix an interrupted run ending before the executable that `directorySource` runs has cleaned up
- Fix an extension's option conflicting with `--next` being accepted in a chain
