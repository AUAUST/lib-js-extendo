---
"@auaust/extendo": patch
---

- Add `createExecutable`, from the new `/executables` entry, to run other programs: a call resolves to the exit code and captured output, or throws an `ExecutableError` holding the output and why it failed: the exit code, the signal that killed the program, or what kept it from starting
- Add `fakeExecutables` to `/testing`, answering for the programs a test's code runs without starting them, unless an answer runs the real one
