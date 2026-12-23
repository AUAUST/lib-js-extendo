---
"@auaust/extendo": patch
---

- Fix tables, fields and wrapping out of line around text wider or narrower than its character count: CJK, decomposed Hangul included, emoji, escape sequences and the times shown to a person
- Fix text wrapped to one word a line in a terminal stating no size
- Fix an extension failing to load, compose, split or set the run being reported without the run options given, as `--silent` and `--output`
- Fix an extension failing to set or report on a run keeping those after it from doing so
- Fix a second, misleading error after a value given as an extension that is none
