---
"@auaust/extendo": patch
---

- Fix the misleading crash of a program whose root is no command, or of a run given an extension that is none: the error names the mistake
- Change a run to write its phases to Node's performance timeline only when `--timings`, debug verbosity or another extension reporting on the run reads them
