---
"@auaust/extendo": patch
---

- Add `checkProgram` to `@auaust/extendo/testing`: awaiting it in a test loads every declaration of a program, runs no action, and rejects with every mistake a run would meet only once it reaches the command; it resolves with the commands unavailable in this environment
