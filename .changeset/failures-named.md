---
"@auaust/extendo": patch
---

- Fix a failure without a message, such as a refused connection, being reported as an empty line: state the errors it gathers, else its name
- Fix a failure being lost when the command's `describe` or the run's `explain` throws: report both
- Fix the misleading error of a command whose `parse` returns no list
- Fix a cleanup deferred once the run has ended being dropped in silence: `defer` throws
- Fix invalid JSON printed for data JSON has no form for: print `null`
