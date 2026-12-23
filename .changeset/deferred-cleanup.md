---
"@auaust/extendo": patch
---

- Add `defer(cleanup)`, for actions and extensions: the run awaits `cleanup` before it ends, on success, failure and a first SIGINT, SIGTERM or SIGHUP, and `await using` runs it earlier; it fails under an older copy of the package unable to defer
- Change a run ended by a first SIGINT, SIGTERM or SIGHUP to end its printer's output before the process dies by that signal; a second signal ends the process at once, unless it is the copy a launcher such as `pnpm` sends
- Fix a run crashing on its next report once its terminal closes
