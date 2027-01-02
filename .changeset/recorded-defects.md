---
"@auaust/extendo": patch
---

- Fix options given after a command's name being reported as unknown when an unknown option stands before that name: only the misplaced one is reported
- Fix a short option written `-s=value` keeping the equals sign in its value
- Change the error on a boolean option given a value, as in `--check=x`, to say that it takes none, instead of calling it unknown
- Add to usage errors the suggestion of a name whose neighbouring characters were swapped, as `map` for `mpa`
- Fix the debug variable of a program named with a leading digit, which no shell could set: `7zip` reads `_7ZIP_DEBUG`
- Fix `--output json` leaving out the `tag` of a tree's nodes
- Fix Chinese and Japanese text running past the terminal's width: lines break between its characters, punctuation kept in place
- Fix the navigator losing a value typed among several when stepping back to it
