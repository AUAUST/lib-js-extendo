---
"@auaust/extendo": minor
---

- Change! two options sharing a short flag, an extension's included, to fail the run naming both declarers, as two sharing a name do
  Migrate: give each option its own `short`: `-h` belongs to the `help` extension and `-V` to `version` where your program adds it.
- Change! two options of one command, or two of extensions, whose names give one key, as `foo-bar` and `fooBar` do, to fail the run naming both, no longer losing one value
  Migrate: rename one of the two options, and read its value by its new key.
- Change! a command's option whose `conflicts` names an option neither the command nor an extension of the run has to fail the run naming both
  Migrate: correct the name or remove it from `conflicts`; where it names an extension's option, such as `quiet`, add that extension to your program.
- Change! a command's option and an extension's, one naming the other in its `conflicts`, to fail the run when both are given, in any order or chained invocation, `next` included
  Migrate: where your program accepts both together, remove the name from `conflicts`.
- Change! a run aborted before its action starts to call no action, one declared inline included, and to end with exit code 130
  Migrate: where a test passes an already aborted signal to reach an action, abort from inside the action instead.
- Change! an executable `directorySource` found that cannot start to fail with an `ExecutableError`, no longer Node's own error
  Migrate: where you read the `code` of that error, read it from the error's `cause`.
- Add `commandOptions` to a resolved invocation: the command's own options that were given
