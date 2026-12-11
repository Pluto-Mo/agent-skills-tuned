### Opening a PR

Invoked at the end of every other playbook.

Work from a git worktree off the project's authoritative trunk (for career-agent-stack: `starixs/main`, fetched first), and keep unrelated work out of it. Rebase into small, landable commits, one thing per commit, listing files explicitly (never `git add -A`). Commit messages are English Conventional Commits with the why in the body. Before commit, reread the whole diff yourself and cut AI slop (stray comments, defensive branches, one-caller wrappers).

Before opening, get an independent review from a fresh hc session on another vendor's model, per **hc-dispatch**. Fold its verdict into the body.

Title: one Chinese sentence, naming the real symbol (function, module, table) when one carries the change. Body: only what the code does not show, per the **pr** skill: why the change, the evidence it rests on, the alternatives rejected, what is known and not done. No real names, phone numbers, emails, passwords or keys. Put logs and long tables in a file or comment and link them.

Stack follow-ups by base branch: a PR that builds on another PR bases on that PR's branch, not trunk. Open the PR ready for review (`gh pr create` without `--draft`) on the project's PR repo. Opening a PR does not start a babysit. Merge once the independent review passed and verification ran (per the project's AGENTS.md).
