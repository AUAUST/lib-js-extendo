---
"@auaust/extendo": patch
---

- Add `subject` and `detail` to the data every reporter method and `lineEntry` take with a text: `reporter.log("removed", { subject, detail })` prints the subject as an identifier, the text, then the detail muted, plain for an agent, and each as its own field in JSON; an older copy of the package running the command prints the text alone, as does a printer of your own reading only a line's `text` until it reads them too
- Add `getReporter()`, giving the current run's reporter
