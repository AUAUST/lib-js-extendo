---
"@auaust/extendo": patch
---

- Fix help joining the lines of `helpNotes` into one for an agent: lines, blank lines and lists print as written
- Fix the trees printed for a person, help included, dropping the spaces a line of text starts with: nested lists keep their indentation
- Fix the `after` text of `helpNotes` never printing on a forwarding command
- Fix help stating an option conflict only on the option declaring it: it shows on both, so stating it on one suffices
