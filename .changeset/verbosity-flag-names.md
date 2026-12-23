---
"@auaust/extendo": minor
---

- Change! the verbosity levels to carry the names of the flags setting them: `important` is now `quiet` and `info` is now `verbose`
  Migrate: replace the levels `"important"` with `"quiet"` and `"info"` with `"verbose"` wherever a `Verbosity` is given or compared, such as `captureProgram`'s `verbosity` or `setVerbosity`; the reporter method `info` keeps its name.
