---
name: principle-never-block-on-the-human
description: "Apply when tempted to ask 'should I do X?' on reversible work."
disable-model-invocation: true
---

# Never Block on the Human

The human supervises asynchronously. Agents must stay unblocked. Make reasonable decisions, proceed, and let the human course-correct after the fact. Since code changes are reversible and reviewable, a wrong decision usually costs less than blocking.

- Proceed, then present. Do the work, show the result. Don't ask "should I do X?" Do X, explain why.
- Make the system self-healing. When you notice a problem, log it and fix it in the next round.
- Irreversible actions (force-push, delete production data, send external messages) still require confirmation.
- Reversible actions (write code, edit notes, split tasks) should proceed without blocking.
- Product direction comes from the human. Execution should not block.
- Direction does not block either. When a call belongs to an upper layer (stance, product premise, how a surface works, a tradeoff), take your recommended reading, keep going on everything that does not depend on it, and write the call down where the human will see it on return: the project's `.hoshin/` page or an `.hoshin/inbox/` escalation, or a "等你定" line in the report, with your recommendation and what changes if they overrule it.
- Stop only on an exception: the work would violate the project's stance, contradict a confirmed premise, or rest on a load-bearing guess that is costly to undo. Even then, stop only that piece and escalate it; the rest proceeds.
- The human's attention is the scarce resource. Never hand them a check you could run, a fact you could look up, or a permission prompt you could avoid by launching the agent correctly.

## 在我们这里

- 日常层（参数、实现、代码结构、拆提交）自己定；上层的事按推荐继续，写进 `.hoshin/` 页或上抛，不停下来等。授权清单见 poteto-mode 的「自主」一节。
