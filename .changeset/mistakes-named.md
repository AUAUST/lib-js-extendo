---
"@auaust/extendo": minor
---

- Change! commands to fail when a required argument follows an optional one, or any follows a variadic one, naming the command
  Migrate: make each argument after an optional one optional, and declare a variadic argument last.
- Change! `option`, `command`, `commandMount` and `forwardingCommand` to throw on a name, alias, short flag or type no argument could match, and `option` on one conflicting with itself
  Migrate: declare names without leading dashes, option names also without spaces or `=`, and short flags as one character.
- Fix a reporter given an error printing an empty line, and given `undefined` failing on an operator: it throws an error naming what it was given, an error kept as the cause
- Fix a program whose working directory is missing being reported as missing itself: the cause of the `ExecutableError` names the directory
