---
"@auaust/extendo": patch
---

- Change help at a group to print the whole contract of the group and its direct subcommands only, deeper commands in overview: usage, description and when to consider them. JSON help still holds every contract
- Change agents' help below the program's root to name the run options after the contract asked for, their own contract staying at the root
- Add to help the count of unavailable commands, in JSON as `unavailable`, with the call listing them
