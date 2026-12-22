---
"@auaust/extendo": minor
---

- Add styled text to what a command's `describe` returns: spans built with `styled` print styled, and a string prints as before; a copy of the package before `0.1.0` running the command prints them as `[object Object]`
- Change! what a `FailureDescriber` returns from `string` to `ReportText`
  Migrate: where you call one yourself, read its result with `readReportText` from `@auaust/extendo/reports`.
- Add a rule for programs an older copy of the package may run: a member added since `0.1.0` is optional on `RunContext` and what it holds, so check it before using it
- Fix a report entry of a kind only a newer copy of the package knows printing `undefined`: its text prints, in every scenario, and a text style only a newer copy knows prints unstyled
- Remove! `ReportingContext` from `/reports`
  Migrate: declare `{ readonly reporter: Reporter }` where you used it, importing `Reporter` from `@auaust/extendo/reports`.
