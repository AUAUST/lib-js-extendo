---
"@auaust/extendo": minor
---

- Change startup to load less, taking a sixth to a quarter off what a run adds to Node's own start
- Change `ScenarioDetector` to allow a promise of the scenario it names
- Change! The first of `defaultDetectors` returns a promise, loading std-env only for a terminal
  Migrate: Await what a detector of `defaultDetectors` returns when calling it yourself.
