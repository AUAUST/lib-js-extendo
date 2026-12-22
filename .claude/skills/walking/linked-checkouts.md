<!-- @reference @auaust/engrenage/metalbrain/shared/linked-checkouts.md -->

# Linked checkouts

Working from your session in another registered repository's linked checkout, the directory `pnpm engrenage link` lists for it, where an agent works under that repository's instructions and gates. Each rule here replaces the `worktree-dispatch.md` step it covers; `§…` names this file's sections.

## Linking

Create or remove a link only on the user's request or confirmation; list or repoint links whenever needed.

## Starting

Before the first dispatch there, report its branch and uncommitted files and list its hold branches of the kinds your skill names, handled as in the main checkout. On its default branch, ask the user for the branch to work on, then switch to it, creating it when absent.

## Dispatch

- **Pool.** At most one agent in flight per linked checkout, counted towards K: `agents dispatch` has no worktree isolation.
- **Base.** The checkout's `HEAD` at dispatch, recorded per agent.
- **Start and resume.** Write the brief or message, each issue cited with its repository's full name, as each checkout resolves shorter references its own way, to a file outside both checkouts, then run `pnpm metalbrain agents dispatch` on the checkout in the background with it, `--effort` when your skill gives one. Treat each tool its `Denied:` line names as refused the agent.

## Review and commit

Review with `git -C <checkout> diff` from the base. Commit by `worktree-dispatch.md` › Committing work, steps 2 and 3, each git command as `git -C <checkout>`, closing only that repository's issues.

## Holding and dropping

`worktree-dispatch.md` › Holding work and Dropping work, their main-checkout case run in the linked checkout on the branch §Starting set, its logs' entries left uncommitted for its next commit.

<!-- @end -->
