# Claude Code 会话钩子

## 基线漂移提醒

在 `~/.claude/settings.json` 现有的 `hooks.SessionStart` 数组里追加下面的条目。把命令中的路径换成已部署脚本的绝对路径。如果启动 Claude Code 的环境找不到 `node`，也请填写 Node 可执行文件的绝对路径。

```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup|resume|clear|fork",
        "hooks": [
          {
            "type": "command",
            "command": "node \"/absolute/path/to/hooks/baseline-drift.mjs\"",
            "timeout": 5
          }
        ]
      }
    ]
  }
}
```

钩子从 Claude Code 传入的 `cwd` 找到检出根目录。已有 `origin` 和本地 `origin/main` 时，它会在临时 Git 目录里限时刷新，失败时使用本地引用。当前检出落后或根目录的 `AGENTS.md` 与基线有差异时，提醒会进入会话上下文。同步或仅领先且 `AGENTS.md` 无差异时，stdout 为空。

[Claude Code SessionStart 钩子文档](https://code.claude.com/docs/en/hooks#sessionstart)
