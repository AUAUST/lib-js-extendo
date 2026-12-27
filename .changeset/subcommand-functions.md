---
"@auaust/extendo": minor
---

- Change! a function among `subcommands`, a command source's `commands` or an extension's `commands` to load a list of commands or a command source: one loading a single command no longer type-checks
  Migrate: replace each function loading one command with a `commandMount` stating its name, its aliases and its origin.
- Add the type `SubcommandSource`, what `subcommands` takes
