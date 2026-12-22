---
"@auaust/extendo": minor
---

- Change! two options sharing a short flag, an extension's included, to fail the run naming both declarers, as two sharing a name do
  Migrate: give each option its own `short`: `-h` belongs to the `help` extension and `-V` to `version` where your program adds it.
- Change! a run aborted before its action starts to call no action, one declared inline included, and to end with exit code 130
  Migrate: where a test passes an already aborted signal to reach an action, abort from inside the action instead.
- Change! an executable `directorySource` found that cannot start to fail with an `ExecutableError`, no longer Node's own error
  Migrate: where you read the `code` of that error, read it from the error's `cause`.
