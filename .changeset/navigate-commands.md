---
"@auaust/extendo": patch
---

- Add the `navigator` extension, from `@auaust/extendo/navigator` and among `defaultExtensions`: a person at a terminal reaching a group without naming a command lists and searches its commands, reads the contract of the one chosen, fills in its arguments and options under the command line they make, what the highlighted choice changes in it marked, then runs it or prints its command line
- Change a run given no command at a group, with `defaultExtensions` at a person's terminal, to open the navigator instead of failing with help; for an agent, CI, a pipe or another `--output` it fails as before
- Add `redirect` to `extension`: it answers a run given no command with the arguments to run instead, or ends it
- Add the optional `detect` to `Output`, the scenario the environment calls for
