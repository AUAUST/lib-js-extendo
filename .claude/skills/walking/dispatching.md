<!-- @reference @auaust/engrenage/metalbrain/shared/dispatching.md -->

# Dispatching

Your skill refines these rules.

## Parallel agents

Your skill's K, when set, caps the agents it counts in flight. Run agents side by side only when none needs another's findings or work, and two costing an analyser's run or more only when the user asks or a decision needs both now.

## Brief content

Open with the lines that apply, in this order, any other line your skill sets before `Report:`:

```
Issue: <issue>          one per issue, or `Draft: <path>`
Backlog: <entry ID>     one per entry the agent works on
Base: <dispatch base>
Report: <path>
Thoroughness: <level>
```

Then what Writing › Transfer texts sets and the findings wanted back, never what the agent works out cheaply:

- A fact only once verified at HEAD, with IDs and paths that exist; anything else as a lead.
- No change to what its issue states, narrowing, extending or rewording it, a report's correction included: the issue records it first, by its owner's rule. None to what the agent's skill sets.
- Each decision the work rests on, with its premise, unless the briefed issue or draft holds it.
- No commit order your skill does not set, and no limit barring the agent records or report file.

## Thoroughness levels

- **Level.** Your skill's; otherwise `standard` for work of unknown cause; otherwise `scoped` for a `trivial` issue, `standard` for another `complexity`, a brief's issues taking their highest, for effort too; otherwise the agent's default. Resuming, add one only with a task of its own.
- **Briefs.** Never estimate an issue's size: only an agent's stop splits it, into issues, and no brief names part of one. One brief names several issues, in tree order, only when they route to one agent, are consecutive in tree order within one review boundary and one repository, are each ready alone, share an owner domain or build one on another, and provide no contract a leaf in flight outside the brief relies on; never withhold its agent's commits to review inside it.
- **`Thoroughness stop: remainder`.** Never resume the agent. Commit what is coherent as `Towards`; leave the rest uncommitted, failing checks included, when the agent continuing it changes files there next, otherwise commit it as `snap` on your skill's hold branch, taken up without waiting for the user. To save a dispatch, make the next issue due for that role ready, then brief one agent on the remainder, then that issue, Briefs' conditions aside; on the remainder alone only when none is due or you can name what joining would hurt. Open with the stopped issue, the report's path, the gaps your review found and where the rest is.
- **`Thoroughness stop: split`.** A report listing one outcome splits nothing: brief the issue again with the report's path, a second such stop on it counting as `Blocked:`. Otherwise commit its work as for a remainder, then write the outcomes it lists as sub-issues of the stopped issue, from its findings (issue-drafts rule › Splits); work no issue holds, as whole outcomes for later briefs.

## Running agents

Let an agent you dispatched finish its brief: what arises meanwhile waits for its report, then goes to a resume or your next dispatch; a limit or instruction the user gives reaches it only when naming it. Message it only for work of its own you can name that is wasted unless it knows now; finding that only probable, propose the message to the user and send nothing without their yes.

## Reports

- **Briefing.** A `Report: <path>` line under `.ai/reports/`, naming task and agent, for each report you forward or read by part.
- **Reading.** Forward a report by its absolute path; read only the `## ` parts you act on.
- **Deleting.** Unless read-only, once a report you briefed is handled and no agent in flight or brief still due cites it: record what it holds beyond your task, then delete it.
- **A writer ending with `Review suggested:`.** Only then, once its work is committed, dispatch a read-only writer, `Thoroughness: scoped`, on the requests served and the range from the parent of the change's first commit, or its series' when the line names one, to its last, as material; raise each finding needing a behavior decision, then brief a writer to apply them.

## Pending work

As a main session, log `pending` each follow-up a later step owes that nothing else holds; close it once handled.

## Backlog

File each finding a report names once that agent's work is committed or dropped, or at once when it changed no file.

<!-- @end -->
