---
"@auaust/extendo": patch
---

- Add `project` to what `launch` loads: the copy of `@auaust/extendo` the project in `directory` resolves runs the commands `runs` chooses, or every one, supplying the engine and the default output and extensions, unless it is missing or older than the program's
- Add to `extensions`, wherever a program runs, is captured or is checked, a function composing the default extensions: `(defaults) => [...defaults, version("1.2.3")]`
- Change the protocol version to promise that a copy runs programs declared with any older copy of its version from 0.3.0 on, a release breaking that raising it
