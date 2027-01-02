<!-- @reference @auaust/metalbrain/skills/instruction-writing/drafting.md -->

# Drafting

## Placement

Put each rule with its owner, at the narrowest location every agent acting on it loads before it must act: an `AGENTS.md` section for every agent; a surface's `paths` rule for agents editing it; the skill for its agent in every run; a supporting file reached from those steps for some modes or steps only, never for a rule every run needs to act right, whatever a word cap leaves; a shared file for several skills' agents.

- Claude Code loads a `paths` rule only when its Read tool opens a matching file.
- Advice on a recurring operation, too rare for a skill and tied to no file read, goes in a guide (`pnpm metalbrain guide`), which nothing ensures is read: nothing strict, only what neighbouring code and rules do not show, its description stating when it helps.
- Keep feature documentation, file inventories, API details and records of changes out of `AGENTS.md` and rules.
- Never edit a block a `<!-- @reference <reference> -->` marker opens: change its source, or add project rules after its `@end`.

## Form

- **Rules of one kind differing by situation, which no criterion decides.** A table, situation column first, or one `**Situation.** action` item each where they need sentences.
- **A step-by-step path.** The principle it follows, with its premise, keeping exact the stop and refusal lists, data agents cannot guess, and weighing criteria and units.
- **A rule tooling enforces with a message saying what to do.** Delete it, or keep the shortest general rule under "Enforced by tooling" where many agents meet it.
- **A rule a tool could check but none does.** Propose the check as a backlog entry, keeping existing prose until it exists; a case few agents meet gets an instruction only where no check can catch it.

<!-- @end -->
