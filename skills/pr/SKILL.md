---
name: pr
description: "用于撰写 PR 标题和正文：中文一句话标题，正文只写代码里看不出来的（为什么改、依据、放弃的方案、已知没做的），配最小的图和改前改后的证据。适用于开 PR、起草或改写 PR 正文，或希望 PR 更便于审阅时。"
metadata:
  credits:
    skill: show-me
    author: Dex Horthy
    organisation: Humanlayer
    url: "https://github.com/humanlayer/skills/blob/main/plugins/show-me/skills/show-me/SKILL.md"
---

**标题**：中文一句话，写具体变化（例：「开页段遇到登录墙时退回登录段重登」）。

**正文**：只写代码里看不出来的。不复述 diff 里看得见的东西（改了哪些文件、函数叫什么、测试数字堆砌）。不写真实姓名、手机号、邮箱、口令、密钥，不写 `.hoshin/` 的内容。

```markdown
## 为什么改

<一两句：哪里不对、对谁有影响。必要时配一个最小视图>

## 依据

- **改前：** <截图 / 输出 / 失败的测试>
  **改后：** <截图 / 输出 / 通过的测试>
- <独立审查的结论，一句；真站跑的结果，一句>

## 放弃的方案

- <方案>：<为什么不选>

## 已知没做的

- <没审、没跑、没做、留到以后的>
- **单向门：** <只在这次改动难以撤回时写：撤不回的是什么、影响到谁>
```

## 各部分

跳过所有开场白，保持文字简短。用 `GLOSSARY.md` 里的词。哪一节确实没内容就整节删掉，不凑段落。

### 为什么改

先一两句话讲清问题。图只在它比文字更快讲清「为什么」时才放：选能表达要点的最小视图，放在它支持的那句话旁边。

- 使用伪代码展示逻辑或算法：

```text
on(save)
  if content is unchanged
    return cached result
  write new content
  return fresh result
```

- 使用调用树展示运行时控制流：

```text
submitForm
  createSession
    persistPrompt
    launchAgent
  navigateToSession
```

- 使用组件树展示 UI 结构，并包含重要的状态与模块边界：

```text
<SessionPage> (apps/example/src/routes/session.tsx)
  useSessionEvents()
  <SessionToolbar>
    <RunSkillButton> (packages/ui)
```

- 使用浅层文件树展示文件职责或大范围重构：

```text
src/
├── commands/       # parses user actions
├── sessions/       # owns session state
└── transport/      # sends API requests
```

- 使用 Mermaid 展示组件交互、控制流或数据流：

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant Daemon
    User->>UI: choose command
    UI->>Daemon: send expanded prompt
    Daemon-->>UI: stream result
```

- 当要点在于具体变化，而周边结构已经存在时，使用 `diff`。让 diff 的形状匹配主题。

对于组件变更：

```diff
 <SessionPage>
   useSessionEvents()
   <SessionToolbar>
+    <RunSkillButton />
   <SessionTimeline>
+    <SkillResultCard />
```

对于文件布局变更：

```diff
 src/
 ├── commands/
+│   └── show-me.ts       # expands the slash command
 ├── sessions/
-└── transport.ts
+└── transport/
+    ├── client.ts
+    └── stream.ts
```

对于调用树或调用栈变更：

```diff
 submitForm
   createSession
     persistPrompt
+    expandSkillMention
     launchAgent
-  navigateToSession
+  navigateToSession
+    subscribeToEvents
```

对于状态或控制流变更：

```diff
 on(save)
-  write content
+  if content is unchanged
+    return cached result
+  write new content
+  invalidate cache
```

- 当大部分内容都是新的、省略上下文会掩盖职责或顺序，或者用户需要一个可复制的目标形状时，展示完整代码块：

```ts
function expandSkill(command: string): string {
  const skillName = command.slice(1);
  return `use the ${skillName} skill`;
}
```

#### 指引

只保留回答「为什么这样改」所需的调用、文件、props、状态和边界。一般一张图就够，别让读者承受过多信息。

### 依据

提供能证明变更有效的具体证据，并展示改前和改后。

如果环境已准备好且变更涉及视觉效果，截图是 S 级证据（只截应用窗口）。

执行结果是 A 级证据，例如测试结果、命令输出。长日志放进文件或评论，正文只放链接。

独立审查（hc 里异厂商的全新会话）的结论、真站跑的结果，各留一两句。

### 放弃的方案

只写审阅者会问「为什么不这样」的那几个。没有真正的替代方案就删掉这一节。

### 已知没做的

没审、没跑、没覆盖的写在这里，不藏。

单向门：两扇门里，双向门可以退回，单向门不行（删数据、改冻结的表结构、对外发出的东西、迁移后无法回退）。只有单向门才写这一行，说清撤不回的是什么、影响到谁、范围多大（布局偏移、下游调用方、已投出的申请……）。
