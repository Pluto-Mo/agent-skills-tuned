---
name: interrogate
description: "Use for \"interrogate\", \"adversarial review\", \"multi-model review\", \"challenge this\", \"stress test this code\", \"find blind spots\", or \"tear this apart\". Adversaries try to break a change or design, and only findings proven by a run survive."
disable-model-invocation: true
---

# Interrogate

**输出用中文**（回复、报告、写出的文档）；文件路径、命令、代码标识符保持原样。


Adversaries try to break a change or a design. A finding survives only when a run proves it. Report the findings. Do not apply fixes.

## Frame

The scope is what the user names. Otherwise it is the branch diff from its merge base with the base branch, through the working tree. State the intent with the **in-your-own-words** skill, from the user's message, the commits, and the PR description. When the intent is unclear and the user is present, ask; otherwise state the reading you chose and proceed.

## Fan out

Run Phase A steps 3 and 4 and Phase B of the **arena** skill, with four changes. Take the adversaries from the review-panel row per **hc-dispatch**, dropping any seat from the vendor that wrote the change. Copy the scope's uncommitted changes into each worktree. Start each adversary as a read-only hc terminal. In place of the arena task and rationale, give each adversary the scope, the intent, and this brief:

> Break this change. Prove each finding with a run against the real code, such as a failing test, a repro script, or command output that shows the wrong behavior. For a design or plan, run a prototype or probe the current tree. Keep repros in your own worktree. Report each finding with a title, the exact command, the output it printed, and the output the intent requires. Leave out anything you did not run. That covers style, naming, structure, and risks that need a future change to matter. No findings is a valid result.

## Verify

Verify each finding per arena Phase F by rerunning its command. Keep a finding when the output shows the failure and the failure breaks the intent. Drop the rest. Merge findings that share a root cause.

Skip arena Phases C, D, and E. Adversaries find different failures, so the verdict keeps every verified finding, not one adversary's list.

## Output

- **意图**：the restatement.
- **发现**：for each verified finding, the command, its output, how it breaks the intent, and the adversaries that found it. Say「没有核实成立的发现」when none survive.
- **丢弃**：for each adversary, the count of dropped findings and why.
