---
"@auaust/extendo": patch
---

- Fix help joining the lines of `helpNotes` into one for an agent, and dropping the indentation of nested lists for a person: lines, blank lines and lists print as written
- Fix the `after` text of `helpNotes` never printing on a forwarding command
- Fix help stating an option conflict only on the option declaring it: it shows on both, so stating it on one suffices
