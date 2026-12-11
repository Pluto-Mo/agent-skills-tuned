---
name: handoff
description: 把当前对话压缩成交接文档，让另一个代理（hc 里的新会话，或续接后的自己）接手。适用于上下文快满、要把一段活交给别的代理、或开新会话接着做时。
argument-hint: "下一个会话将用于什么？"
disable-model-invocation: true
---

编写一份 handoff document（中文），总结当前对话，让 fresh agent 能继续工作：目标、做到哪了、已验证的、没验证的、下一步、关键文件、坑。保存位置：项目有 `.hoshin/` 时放 `.hoshin/handoff/<日期>-<主题>.md`（只留本机，下次回来也找得到）；否则放操作系统临时目录（`$TMPDIR`，否则 `/tmp`）。不要保存到会被提交的位置。

要交给 hc 里的代理接手时，按 **hc-dispatch** 起新会话，任务书第一行读 poteto-mode 的 `worker.md`，第二行指向这份文档。

在文档中包含 "suggested skills" section，写明下一个 agent 应调用 Skill 工具并指定哪些 skills。

不要重复已经被其他 artifacts 捕获的内容（specs、plans、ADRs、issues、commits、diffs）。改用 path 或 URL 引用它们。

删去任何敏感信息，例如 API keys、passwords 或 personally identifiable information。

如果用户传入了 arguments，把它们视为下一次 session 的关注点描述，并据此调整文档。
