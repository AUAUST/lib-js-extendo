---
"@auaust/extendo": patch
---

- Add the reporter method `progress(text, { settled, total })`, stating what a run is doing now: a person at a terminal sees it by default as one line updated in place with its count and running time, erased by the next report, by `progress(null)`, as the next chained command starts and as the run ends, on a second signal too; `--verbose` prints each new text as a line in every scenario; it is optional, so call it as `progress?.()`: under an older copy of the package it shows nothing
- Add an optional `status` method to `Printer`, which receives the current progress at the default verbosity; a printer without it shows none there, and any printer receives `progress` entries under `--verbose`
- Add `progress` to `ReportKind` and to the kinds of `ReportEntry`: a map or switch typed to cover every one needs it, while a printer or reporter double needs no change
- Add `progressEntry`
