---
"@auaust/extendo": patch
---

- Add `createExecutable`, from the new `/executables` entry, to run other programs: a call resolves to the exit code and captured output, or throws an `ExecutableError` holding them
- Add `fakeExecutables` to `/testing`, answering for the programs a test's code runs without starting them
