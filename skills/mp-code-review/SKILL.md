---
name: mp-code-review
description: "从固定点（commit、branch、tag 或 merge-base）开始，按 Standards（是否符合本仓库记录的规范）和 Spec（是否做对了要做的事）两个轴线审查变更。两条轴各交给 hc 里一个全新的异厂商审查会话，并排报告。适用于用户想审查 branch、PR、进行中的变更，或要求“review since X”时。"
---

对用户提供的 fixed point 与 `HEAD` 之间的 diff 做双轴 review：

- **Standards**：代码是否符合这个 repo 记录下来的 coding standards？
- **Spec**：代码是否忠实实现来源 issue / spec？

两个轴线各交给 hc 里一个全新的审查会话并行运行（按 **hc-dispatch**：默认 Agy `gemini-4-neon-high`；作者是 Agy 时用 Codex high），避免互相污染 context；然后这个 skill 聚合它们的 findings。审查只审不改。

## 流程

### 1. 确定 fixed point

用户说的任何内容都是 fixed point：commit SHA、branch name、tag、`main`、`HEAD~5` 等。用户没有指定时，用当前分支和项目权威主干（先 fetch，如 `starixs/main`）的 merge-base，并在报告里写明。

先捕获一次 diff command：`git diff <fixed-point>...HEAD`（three-dot，因此比较对象是 merge-base）。同时用 `git log <fixed-point>..HEAD --oneline` 记录 commits 列表。

继续前，确认 fixed point 能解析（`git rev-parse <fixed-point>`），并且 diff 非空。错误 ref 或空 diff 应该在这里失败，而不是进入两个并行 sub-agents 后才失败。

### 2. 找到 spec 来源

按以下顺序寻找来源 spec：

1. 这次改动的 PR 正文、commit messages 里引用的 issue，以及 `.hoshin/tickets/` 下对应的任务文件。
2. 用户作为 argument 传入的 path。
3. `docs/`、`specs/`、`shell/specs/`、`.hoshin/` 下与 branch name 或 feature 匹配的规范或面页。
4. 都没有时，用 **in-your-own-words** 从 commits 和对话里写出一段意图，作为 Spec 轴的依据，并在报告里标明「意图是推断的」。不去问用户。

### 3. 找到 standards 来源

搜索 repo 中所有记录代码应该如何写的文件：`AGENTS.md`（及子目录的 `AGENTS.md`）、按改动路径触发的 `REVIEW.md` 条目、界面规范（如 `shell/src/ui/DESIGN.md`）、`GLOSSARY.md`、`docs/adr/`；`CODING_STANDARDS.md` 或 `CONTRIBUTING.md` 存在时也列入。

在 repo 自己记录的 standards 之外，Standards 轴线始终带有下面的 **smell baseline**：一组固定的 Fowler code smells（_Refactoring_ 第 3 章），即使 repo 没有任何约定也适用。有两条规则：

- **The repo overrides.** 已记录的 repo standard 永远优先；如果它认可 baseline 会标记的东西，就压制该 smell。
- **Always a judgement call.** 每个 smell 都是带 label 的 heuristic（例如 "possible Feature Envy"），不是硬性违规；和这里的其他 standard 一样，跳过 tooling 已经强制检查的内容。

每个 smell 按 _what it is_ -> _how to fix_ 读取，并对照 diff：

- **Mysterious Name**：function、variable 或 type 的名称没有说明它做什么或装什么。-> rename it；如果找不到诚实名称，设计本身可能浑浊。
- **Duplicated Code**：同一 logic shape 出现在多个 hunk 或 file 中。-> 抽出共享形状，让两边调用。
- **Feature Envy**：method 访问另一个 object 的 data 多于自己的 data。-> 把 method 移到它羡慕的数据上。
- **Data Clumps**：同几组 fields 或 params 总是一起出现。-> 包成一个 type 来传。
- **Primitive Obsession**：primitive 或 string 代替了值得拥有自有 type 的 domain concept。-> 给该 concept 一个小 type。
- **Repeated Switches**：对同一 type 的相同 `switch`/`if` cascade 在改动中重复。-> 换成 polymorphism，或共享一个 map。
- **Shotgun Surgery**：一个 logical change 迫使 diff 分散修改很多文件。-> 把一起变化的东西收拢进一个 module。
- **Divergent Change**：一个 file 或 module 因多个无关原因被修改。-> 拆分，让每个 module 只因一个原因变化。
- **Speculative Generality**：为 spec 没有的需求增加 abstraction、params 或 hooks。-> 删除它，inline 回来，直到有真实需要。
- **Message Chains**：caller 不该依赖的长链式导航 `a.b().c().d()`。-> 把这段导航藏到第一个 object 的一个 method 后面。
- **Middle Man**：class 或 function 基本只是在继续委托。-> 删掉它，直接调用真实目标。
- **Refused Bequest**：subclass 或 implementer 忽略或 override 了继承来的大部分内容。-> 去掉 inheritance，使用 composition。

### 4. 并行启动两个审查会话

按 hc-dispatch 同时起两个会话，各自一份任务书，用 `hc wait` 等两边都回来，再聚合报告。两份任务书都加上：每条发现附可复跑的命令或引用的代码行；没核实过的不报。

**Standards 任务书** 包含：

- 完整 diff command 和 commit list。
- Step 3 中找到的 standards-source files 列表，**以及 Step 3 的 smell baseline 全文**；sub-agent 没有其他方式读取它。
- Brief："Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk. Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but baseline smells are always judgement calls, and a documented repo standard overrides the baseline. Skip anything tooling enforces. Write in Chinese, under 600 characters per file group."

**Spec 任务书** 包含：

- Diff command 和 commit list。
- Spec 的 path 或已获取内容。
- Brief："Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Write in Chinese, concise."



### 5. 汇总

在 `## 规范（Standards）` 和 `## 意图（Spec）` headings 下展示两个 reports，可原样或轻微清理。**不要**合并或重新排序 findings；这两个轴线刻意保持分离（见 _为什么是两条轴线_）。

每条发现我先判断「修 / 记 / 不改」并标在条目后。最后用一行总结：每个轴线的 findings 总数，以及每个轴线内最严重的问题（如果有）。不要跨轴线选一个总冠军；分离就是为了避免这种 reranking。

## 为什么是两条轴线

一个变更可能通过其中一个轴线，但失败在另一个轴线：

- 代码符合所有 standard，但实现了错误的东西 -> **Standards pass, Spec fail.**
- 代码完全符合 issue 要求，但破坏了项目约定 -> **Spec pass, Standards fail.**

分开报告能避免一个轴线掩盖另一个轴线。
