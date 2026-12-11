# agent-skills-tuned

本机调优过的两套技能包，按我们的协作方式改过。`~/.agents/skills/<名>` 和 `~/.claude/skills/<名>` 软链到这里的 `skills/<名>`。

- 上游：backnotprop/pstack @67d4f26（cursor/plugins/pstack 的镜像）、vinvcn/mattpocock-skills-zh-CN @d57f982
- 第一个提交是上游原样；之后每个提交是一项调优，`git log -p` 看改了什么。上游更新时，在新分支放上新版，再把调优提交 rebase 上去。
- 不要用 `npx skills update` 更新：它会直接覆盖软链指向的文件。
