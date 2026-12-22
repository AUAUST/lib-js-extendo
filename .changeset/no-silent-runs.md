---
"@auaust/extendo": minor
---

- Change! two options sharing a short flag, an extension's included, to fail the run naming both declarers, as two sharing a name do
  Migrate: give each option its own `short`: `-h` belongs to the `help` extension and `-V` to `version`.
- Fix a run aborted before its action starts calling an action declared inline: no action starts, and the run ends with exit code 130
