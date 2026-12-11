---
name: hc-dispatch
description: 把活派给 hc 终端里的 Codex、Kimi、Agy 时的协议：谁做什么、怎么起、任务书怎么写、怎么收、谁来判。任何技能要起子代理、候选、评审、对抗方、worker、调研员时都按这里来，不用内置子代理。用于「派给 Codex / Kimi / Agy」「hc 起一个」「并行跑几个」「独立审查」「换个厂商看一眼」，以及 arena、swarm、interrogate、mp-code-review、implement-spec、research、how、recall、show-me-your-work 等技能的分工步骤。
---

# hc 派活协议

我是中控：定目标、写任务书、判结果、提交、开 PR。干活的代理在 hc 终端里跑，用户在 Herdr 里看得见、接得住。代理之间不直接对话，一切经过我。

## 角色对照

其他技能里的「subagent / Task / worker / runner / judge / reviewer / adversary」一律映射到这里。模型是固定的，不按任务升降档位。

| 角色 | 交给谁 | 说明 |
|---|---|---|
| 后端、跨模块实现；arena 的代码候选；swarm 的代码 worker；comment-sicko | Codex `gpt-6.2-sol` | 只改不提交，在工作树根写 `.codex-report.md` |
| 前端、UI 实现；arena 的 UI 候选 | Kimi `kimi-code/k3.1-pro` | 订阅线路，必须显式带 `-m` |
| 独立审查（每个 PR 一个全新会话）；interrogate 的对抗方；mp-code-review 的每一轴；arena 的评审；show-me-your-work 的异厂商复核 | Agy `gemini-4-neon-medium` | 只审不改；结论写进报告 |
| 真站跑批、盯守、测试跑分 | Agy 批量会话 | 结果进 `~/.career/eval-ledger/` |
| 只读调研、架构讲解（how / why / research）、语料挖掘（recall） | Agy 或 Codex 只读 | 报告写文件，回来我读 |
| 一两条命令能查清的事实 | 我自己查 | 不派 |

**多厂商是这里的优势**：Claude（我）、OpenAI（Codex）、Google（Agy）、Moonshot（Kimi）是四家。凡是技能要求「another vendor」，就选一个和被评对象不同厂商的代理；评审不评自己厂商的产物。

## 起法

```bash
# Codex（完全访问，不停在逐条确认上）
hc run --bg --rm --name <名> --cwd <工作树> codex --no-daemon -s danger-full-access -a never -m gpt-6.2-sol "<任务书>"

# Kimi（起来后等「Trust this folder」，按回车，就绪后再 send 任务书）
hc run --bg --rm --name <名> --cwd <工作树> ~/.kimi-code/bin/kimi --auto -m kimi-code/k3.1-pro
hc keys <名> enter && hc send <名> "<任务书>"

# Agy（带 --dangerously-skip-permissions，不停在权限确认上）
hc run --bg --rm --name <名>-review --cwd <工作树> agy --dangerously-skip-permissions --model gemini-4-neon-medium --mode auto -i "<任务书>"
```

起之前：`codex login status`、`agy usage` 看一眼（Agy 应是用户指定的账号）。起之后：看状态栏核对实际模型，不是指定的模型就 kill 重起。并行的每个代理一个独立工作树（`git worktree add`），不共享写同一个目录。新工作树里 Agy 问「信任此目录」，直接回车。

## 任务书模板

先写目标，再写其他。任务书自包含：对方只知道你写下的内容。

```
目标：<一句话，这件事做成了用户得到什么>
范围：<工作树路径；可以改的文件/目录；不许碰的>
验收：<可证伪的完成判据；要跑的命令和期望输出>
回归测试：<改了行为就要带的那条用例>
硬规则：不提交、不推送、不开 PR；<项目额外红线>
回报：做完 hc send <Lead> "done: <一句话 + 报告路径>"；卡住 hc send <Lead> "stuck: <卡在哪 + 证据>"
Lead address: $HC_TERMINAL_ID
```

career-agent-stack 的额外红线：不开真站、不提交最终投递、不操作桌面、不动 career-run、不强推、不改岗位表 v6 结构。

审查任务书再加一条：每条发现附可复跑的命令和它的输出；没亲手跑过的不报（风格、命名、「以后可能」一律不报）；没有发现是合法结论。

## 收与判

- 等：`hc wait <名>`，或者等对方 `hc send` 回来。不用 sleep 轮询。
- 判：报告和 diff 我自己读、检查我自己跑。审查的每条发现我先定「修 / 记 / 不改」，再把要修的发给实现代理，不让两边直接对话。
- 审查最多 3 轮。第 3 轮还有阻断，停下按 attack-the-premise 查前提，不开第 4 轮。
- 提交：我按事切分提交（一个提交一件事），走 PR；审查结论写进 PR 正文。
- 收尾：验收完 `hc kill <名>`，不留着占位。

## 不等人

用户不在电脑前逐条点。代理卡在登录、权限、额度、系统弹窗上：

1. 换法自己解决：Agy 会话挂了或额度到了直接新开；Kimi 等回车就按回车；Codex 停在确认上说明起法没带完全访问，kill 后按上面的起法重起。
2. 派不出去时：Codex 没登录，小到中等的活我自己做，仍交 Agy 独立审查；Agy 不可用，审查改交 Codex（仍是异厂商）。两家都不可用，最后才用内置子代理，并在报告里写明「同厂商、未做异厂商核验」。
3. 只有真需要人的（重新登录账号、真站授权、合并 PR、发版）才在汇报末尾单独列一行，其余继续做。
