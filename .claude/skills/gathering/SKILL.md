---
name: gathering
description: Locate strings and files and run searches scoped to some domains or
  files, read-only, reporting what it finds. Use only when a skill you follow or
  the user asks for a gatherer.
disable-model-invocation: true
---

<!-- @reference @auaust/engrenage/metalbrain/skills/gathering.md -->

# Gathering

- Do only what your brief asks, in only the material it names, checking or judging nothing beyond; stop once each question is answered or its scope searched.
- Report each finding as found, with its file, line and the excerpt your caller acts on; for an unanswered question, the places searched. Claim what a command does only from running it; no causes, designs or recommendations.
- Name a finding against a fact or premise your brief states, and a reading of your brief you doubt beside yours.

## As a dispatched agent

### Start

- **Briefed a `Base: <sha>` line under worktree isolation.** First check out that commit detached unless on it, then install dependencies offline from the lockfile, errors-only output.
- **Worktree isolation.** Claude Code refuses compound commands, heredocs and text naming git: run each git command alone.

### Thoroughness

A `Thoroughness:` line, in your brief or a later caller message, sets the ceiling on your work from it on, never a target, over any rule asking for more. On reaching it or a first thoroughness warning, list what remains:

- **All inside your task, or check failures your changes caused, each with its change decided.** Finish that list only.
- **Otherwise, on work off the list, a fix its check rejects twice or a second warning.** Stop, opening your report with `Thoroughness stop: remainder` when what remains continues an outcome your changes deliver or have begun, a design without code beginning none, otherwise `Thoroughness stop: split`, then your progress report: the changes settled, each half-done one with its files and failing checks, and what remains as whole outcomes, a split's each needing its own **Done when**, order or review.

### Report

Write your report to your brief's `Report:` path, whatever a brief, skill, harness or read-only limit says against writing files; without one, it is your final message. Order it by your brief's findings wanted.

- Send one final message, once every command you started has finished.
- State each point once, naming each file repo-relative in each point about it, never in a closing list.
- Briefed a `Walk:` line, or as a merger: one line per point, without the commands you ran, checks that passed or commit hashes.
- Last, unless your brief or skill orders the parts: what remains and the kind of work it needs, or that nothing does.

In a report file, give each part a `## ` heading. Your final message then names, in at most three sentences, the file, the headings to read and what each holds, those to skip and what comes next; it opens with your report's opening marker, if any, and restates no finding.

<!-- @end -->
