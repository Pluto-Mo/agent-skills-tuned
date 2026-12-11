# agent-skills-tuned

两套 agent 技能包的调优版，适配一种工作方式：一个中控会话，通过终端把活派给多家编码代理（Codex、Kimi、Antigravity、Claude）；回复和文档用中文。

## 上游

- **pstack**（poteto / Lauren Tan）：经独立镜像 [backnotprop/pstack](https://github.com/backnotprop/pstack)（@67d4f26），原仓库 [cursor/plugins/pstack](https://github.com/cursor/plugins/tree/main/pstack)。MIT，见 `LICENSE-pstack`。
- **mattpocock skills 中文版**：[vinvcn/mattpocock-skills-zh-CN](https://github.com/vinvcn/mattpocock-skills-zh-CN)（@d57f982），原仓库 [mattpocock/skills](https://github.com/mattpocock/skills)。MIT，见 `LICENSE-mattpocock-zh`。

## 改了什么

第一个提交是两个包的上游原样；之后每个提交是一项调优，理由写在提交信息里，`git log -p` 就是改动记录。主要改动：

- **poteto-mode** 仍是总入口。结构不变（不可让步的触发、24 条原则、自主、分工、playbook、回复写法），每一块换成这套工作方式的做法；每条原则技能末尾加了「在我们这里」一节。
- **hc-dispatch**（新增）替代子代理调用：按角色定模型和档位的路由表（四家厂商）、起法、任务书模板、审查规则、代理卡住时怎么办。
- **grilling** 保留对齐式追问，加上先复述、能实验定的先做实验，以及用户不在时不停等的模式。
- **domain-modeling** 改成工程层的共同语言（产品词 ↔ 代码名 ↔ 界面字），和另一套管上层判断的页互补。
- 面向用户的输出模板换成中文；**unslop**、**technical-writing** 补了中文规则。
- 和其他工具重复、或会写进 `CLAUDE.md` 的技能删掉了。
- `bin/winshot`：macOS 上只截某个应用的窗口，不抢前台。`hooks/baseline-drift.mjs`：会话开始时，检出落后 `origin/main` 就提醒。

## 用法

把 `skills/<名>` 链进 agent 的技能目录。这里用 [skillshare](https://github.com/runkids/skillshare)：`skillshare link <仓库>/skills`，再部署需要的技能。

## 同步上游

```bash
git remote add pstack https://github.com/backnotprop/pstack
git remote add mp-zh https://github.com/vinvcn/mattpocock-skills-zh-CN
git fetch pstack mp-zh
# 在新分支上按第一个提交的布局放入上游新版，再把调优提交 rebase 上去，逐个技能解决冲突。
```

不要在本仓库的检出上跑 `npx skills update`：它会直接覆盖调优过的文件。
