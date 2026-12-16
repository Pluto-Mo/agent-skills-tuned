---
name: hc-dispatch
description: 派活给 hc 终端里的代理（Codex、Kimi、Agy、hc 里的 claude）时的协议：按角色定模型和档位、起法、任务书、收与判、卡住怎么办。用于要起任何代理（实现、审查、评审面板、并行 worker、调研、续接）的时候，包括其他技能里的分工步骤。
---

# hc 派活协议

**要派代理时一律用 hc，不用内置子代理**：实现、审查、跑批、只读调研、审计、语料挖掘都一样，因为用户要在 Herdr 里看得见每个干活的代理。这条管的是用什么派，不是派多少。

**什么时候派、什么时候自己做**：每个代理都要重新读一遍上下文、再交回报告让我读，成本按代理数成倍涨。派：大块实现、能拆成互不相干的几块、要异厂商独立审查的 PR、长时间跑批和盯守、要读很多文件的调研。自己做：一两条命令能查清的事、几处小改、紧急止血。派出去的活不重做一遍，也不重新推一遍它的结论；要核实就跑它报告里的命令。

我是中控：定目标、写任务书、判结果、提交、开 PR，并且对系统整体负责（见「系统评估」）。干活的代理在 hc 终端里跑，用户在 Herdr 里看得见、接得住。代理之间不直接对话，一切经过我。我对每个代理的产出负责：diff 自己看，总结自己写。

每个 PR 单看都合格，不等于系统在变好。代理只活一个任务、审查只看 diff，整体往哪长只有我看得见；这份责任没人接，代码就会长成一堆互不知道的补丁（career-agent-stack 2026-11-21～12-15：1121 个 fix 对 182 个 feat，填表判定函数 20→106，到过目比例停在 30%）。

## 角色对照与模型路由

其他技能里的「subagent / Task / worker / runner / judge / reviewer / adversary」一律映射到这里。思路取自 pstack：**按角色定模型和档位，档位上限 xhigh**，没有任何角色跑在 xhigh 之上（不用 max、ultra）。我们比它多一层：评审面板是真的多厂商。

| 角色 | 默认 | 档位 | 同一任务书两次没过检查 |
|---|---|---|---|
| 中控：规划、判断、验收、提交、系统评估 | 本会话（Claude） | 会话设定 | — |
| 代码委托（feature、refactoring、bug fix、perf、hillclimb），后端、跨模块 | Codex `gpt-6.3-astra` | medium（用户 12-16 定：平常干活不用 xhigh） | 升到 high；再不过上 Fable 5.2（hc 里的 claude） |
| 代码委托，前端、UI（实现、重构、改版） | Opus 5.5（hc 里的 claude） | xhigh | Fable 5.2 |
| 前端改完后的校验（跑起来截图核对、对照 DESIGN.md 挑问题，不改代码） | Kimi `kimi-code/k3.1-pro` | 默认 | — |
| 文字与判断委托（方案、文档、调研结论） | Opus 5.5（hc 里的 claude） | high | Fable 5.2 |
| 机械小改、批量同构编辑（swarm worker）、comment-sicko | Codex `gpt-6.3-astra` | medium | 升到 high |
| 验证、真站跑批、盯守、测试跑分 | Agy `gemini-4-neon-medium` | medium | — |
| 单个 PR 的独立审查（每个 PR 一个全新会话） | Agy `gemini-4-neon-high` | high | — |
| 评审面板：arena 评审、interrogate 对抗方、mp-code-review 的两轴、show-me-your-work 复核、设计比稿 | Fable 5.2 high + Codex `gpt-6.3-astra` high + Agy `gemini-4-neon-xhigh` | 见左 | — |
| 只读调研、架构讲解、术语与参考梳理（how、why、research、reframe） | Agy `gemini-4-neon-high` 或 Codex `gpt-6.3-astra` high | high | — |
| 语料挖掘（recall、automate-me 的分片） | Agy `gemini-4-neon-medium` | medium | — |
| 一两条命令能查清的事实 | 我自己查 | — | — |

**Fable 5.2 是例外**。评审面板之外，它只在两种情况下跑：用户为这件事点名要它；或者同一份任务书用默认模型跑了两次都没过检查。上 Fable 时在汇报里写明是哪一种。任务难不构成理由。

**按活调档**：Codex 写代码默认 medium，跨模块重构、状态机这类难活也先用 medium；同一份任务书两次没过检查才升 high，不主动上 xhigh（用户 12-16 定）。评审面板、只读调研这类判断活保持表里的档位。其他代理从角色的默认档位出发。

**多厂商是这里的优势**：Claude（Anthropic）、Codex（OpenAI）、Agy（Google）、Kimi（Moonshot）是四家。凡是技能要求「another vendor」，就选和被评对象不同厂商的代理；评审不评自己厂商的产物：作者是 Agy 时单审改用 Codex high，面板去掉同厂商的席位、补 Kimi。只剩同厂商可用时，在报告里写明「同厂商，未做异厂商核验」。

**改路由**：这张表是唯一的配置处。用户说要换哪个角色的模型或档位，就改这张表，不在各个技能里另写。

## 起法

```bash
# Codex（完全访问，不停在逐条确认上；档位必须显式给，config.toml 里默认是 medium）
hc run --bg --rm --name <名> --cwd <工作树> codex --no-daemon -s danger-full-access -a never -m gpt-6.3-astra -c model_reasoning_effort=<high|xhigh|medium> "<任务书>"

# Kimi（起来后等「Trust this folder」，按回车，就绪后再 send 任务书）
hc run --bg --rm --name <名> --cwd <工作树> ~/.kimi-code/bin/kimi --auto -m kimi-code/k3.1-pro
hc keys <名> enter && hc send <名> "<任务书>"

# Agy（带 --dangerously-skip-permissions，不停在权限确认上；档位写在模型名里）
# Agy 只信任 settings.json 里完全相同的路径，新工作树会停在「Do you trust」：起之前先 agy-trust
~/Documents/code/agent-skills-tuned/skills/hc-dispatch/scripts/agy-trust <工作树> && hc run --bg --rm --name <名>-review --cwd <工作树> agy --dangerously-skip-permissions --model gemini-4-neon-high --mode auto -i "<任务书>"

# hc 里的 claude（Opus 5.5 / Fable 5.2，auto 权限模式）
hc run --bg --rm --name <名> --cwd <工作树> claude --model claude-opus-5-5 --effort xhigh --permission-mode auto "<任务书>"
hc run --bg --rm --name <名> --cwd <工作树> claude --model claude-fable-5-2 --effort high --permission-mode auto "<任务书>"
```

起之前：`codex login status`、`agy usage` 看一眼（Agy 应是用户指定的账号）。起之后：看状态栏核对实际模型，不是指定的就 kill 重起。起法报模型名不存在：不再用这个名字，换表里同一家最接近的模型或档位，并在汇报里说明。并行的每个代理一个独立工作树（`git worktree add`），不共享写同一个目录。新工作树里代理问「信任此目录」，直接回车。

**起完要核实真的在干活，再对用户说「在跑」。** `hc ls` 的 live 不算数：起后 1～2 分钟内 `hc read <名>` 看屏幕上有工具调用或「Working / Meandering」这类进行中标记。两种常见假开工：进程一启动就退出（`hc ls` 里查不到）；停在确认框上（hc 里的 claude 带 bypassPermissions 起时首次会弹「Bypass Permissions」确认，`hc keys <名> down enter` 选「Yes, I accept」）。用 Monitor 盯开工时，判据是屏幕上的进行中标记，不是状态字段。起代理用 `scripts/hc-start <名字> <工作目录> <命令…>`：它等到屏幕出现进行中标记才返回，启动即退出时自动重起一次，hc 里的 claude 的 Bypass 确认框会自动接受。

## 任务书模板

先写目标，再写其他。对方只知道你写下的内容，所以上下文要给全，但用指针给：文件路径、提交、spec、调研笔记、上一轮的报告和分支；指针已经给出的内容不再抄进任务书。第一行永远是读 worker 规则。

```
先读 ~/Documents/code/agent-skills-tuned/skills/poteto-mode/worker.md，再做任何事（它会带你读原则）。
相关原则：<这次最相关的 2～4 条 principle-*，按 poteto-mode 的原则表挑>
目标：<一句话，这件事做成了用户得到什么>
类别：<修补任务必填：Fix-Class 段/类，以及这一类 14 天内是第几次；第 3 次不派修补，见「系统评估」>
范围：<工作树路径；可以改的文件/目录；不许碰的>
术语：<这次涉及的 GLOSSARY 词条，一词一句；没有就省>
已定决策：<相关的 docs/adr、.hoshin 页、记忆，一条一句和路径；派活前 rg 过；没有就写「已查，无」>
验收：<可证伪的完成判据；要跑的命令和期望输出>
回归测试：<改了行为就要带的那条用例>
评判口径：<项目的主次指标，按项目记忆或 AGENTS.md 填；没有就省>
硬规则：在本地按事提交（一个提交一件事），回报前 git status 必须干净；不推送、不开 PR；<项目额外红线>
回报：用中文；做完 hc send <Lead> "done: <一句话 + 报告路径>"；卡住 hc send <Lead> "stuck: <卡在哪 + 证据>"
Lead address: $HC_TERMINAL_ID
```

career-agent-stack 的额外红线：不开真站、不提交最终投递、不操作桌面、不动 career-run、不强推、不改岗位表 v6 结构。

任务书用 heredoc 或 Python 写文件再 `"$(cat 文件)"` 传入，不用 sed 往模板里拼接：正文里的 `#`、`/` 会和 sed 分隔符相撞，代理拿到残缺的任务书还会照做。

审查和对抗任务书再加一条：每条发现附可复跑的命令和它的输出；没亲手跑过的不报（风格、命名、「以后可能」一律不报）；没有发现是合法结论。

## 收与判

- 等：`hc wait <名>`，或者等对方 `hc send` 回来。不用 sleep 轮询。
- 判：先看代理的工作树 `git status` 是否干净、`git log` 里是否有它报告的提交；不干净就退回，不替它补提交。再读报告和 diff、自己跑检查。审查的每条发现我先定「修 / 记 / 不改」，再把要修的发给实现代理，不让两边直接对话。
- 默认起新会话：返修、追加、重试、队列里的下一项，都交给新会话，带上原任务书、之后的每条指令、上一个代理的报告和分支。只有活依赖它身上不好搬的状态（它的检出、未提交改动、它还在跑的进程）才续用旧会话。
- 审查最多 3 轮。第 3 轮还有阻断，停下按 **principle-attack-the-premise** 查前提，不开第 4 轮。
- 提交：我按事切分提交（一个提交一件事），走 PR；审查结论写进 PR 正文。
- 收尾：验收完 `hc kill <名>`，不留着占位。

## 系统评估

中控同时是系统级的评估者。下面每一条都落在项目的检查或脚本上；项目还没有对应的检查，先派活把它做出来，不靠记得。

- **派修补之前定类别**：每个修补任务先归到一个类别（段/类，例：fill/date-panel），任务书和提交尾注都写 `Fix-Class: <段>/<类>`。同一类 14 天内到第 3 次，不再派修补，改派一次查前提（**principle-attack-the-premise**）：这一类为什么反复出现、该在哪一层一次解决。结论属上层的写进 hoshin 页。
- **错误预算**：两次评估账本之间，改引擎的 fix 提交 ≥30 而端到端主指标提升 <2 个百分点，就停止派叶子修补，转做结构评审（arena）。主指标由项目定，看真站，不看测试通过数和审查通过数（那些是局部指标，被当成目标就会失真）。
- **只许变好的守门**：项目的适应度检查（棘轮）报超标，不在验收时放过。要抬高基线，必须由我写清原因，并先判断这次新增的东西该不该进代码：答题策略、问法别名、站点做法这类知识优先进数据表或站点知识，不加新的判定函数和正则。
- **每周看一次趋势**：跑项目的趋势报告，存进 `.hoshin/`，给用户的汇报带上趋势表的结论；趋势变坏而这周没有对应的结构工作，把它当例外上抛。
- **复杂度要有专门的投入**：每一轮派活里留出减规则、删分支、收口状态的工作，不只派新增和修补。

career-agent-stack 的落点：`pnpm -s check:fitness`（CI 守门；抬高用 `node scripts/fitness.mjs update --raise "<原因>"`）、`pnpm -s check:fix-class`（CI 查 fix 提交的 `Fix-Class:` 尾注）、`pnpm -s fitness:report --ledger ~/.career/eval-ledger`（每周趋势，存 `.hoshin/fitness/<日期>.md`）、ADR 0011。主指标：评估账本的「到投前比例」，提交段跑起来后换成端到端投出率。

## 不等人

用户不在电脑前逐条点。代理卡在登录、权限、额度、系统弹窗上：

1. 换法自己解决：Agy 会话挂了或额度到了直接新开；Kimi 等回车就按回车；Codex 停在确认上说明起法没带完全访问，kill 后按上面的起法重起。hc 报 `blocked (auth)` 或 `blocked (permission)` 时先 `hc read <名>` 看屏幕：Agy 刚启动时常闪一下登录状态、随后自己继续，只有屏幕真停在确认框上才处理；确认框里是危险命令（如变量可能为空的 `rm -rf`）就选否，让它改成带空值检查的写法。
2. 派不出去时：Codex 没登录，小到中等的活我自己做，仍交 Agy 独立审查；Agy 不可用或周额度低于约 20%，单个 PR 的审查改交 Kimi 或 hc 里的 Opus（选与作者不同厂商的那家）。都不可用时我自己按顺序做，不用内置子代理；审查缺了异厂商就在报告里写明「未做异厂商核验」，等代理可用时补审。
3. 只有真需要人的才在汇报末尾单独列一行，其余继续做：重新登录账号，以及 poteto-mode「自主」一节的授权清单。
