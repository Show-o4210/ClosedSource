# 反向贡献指南

1. 阅读[行为准则](CODE_OF_CONDUCT.md)，确认你愿意收到自动拒绝。
2. [提交一张工单](https://github.com/Show-o4210/ClosedSource/issues/new/choose)。一句话就够了。
3. 第一张回执有续集时，等机器人以 **Not planned** 关闭你的 Issue，再重开原帖。无法重开时，发一条只含小写 `/appeal` 的评论即可。仅限原作者在自己的已关闭 Issue 中使用。
4. 两种方式共用两次剧情上诉，每轮选一种，等回执再继续。普通留言无效，独立上诉另起一案。想看别的故事请在[离线剧场](README.md#本地领一张)选剧，不必刷单。
5. 贡献完成。欢迎把回执留作纪念，分享前请遮盖他人信息。

PR 不支持评论上诉。维护者会手动关闭参与玩笑的 PR，不合并。请别专门为此开发功能。

真正的改进建议、错别字、无障碍问题或冒犯性文案，请在[人工服务台](https://github.com/Show-o4210/ClosedSource/issues/1)留言。附上回执编号便于定位。安全问题请先阅读 [SECURITY.md](SECURITY.md)。

## 本地开发

需要 Node.js 22+。在仓库根目录运行以下命令，无需安装依赖。

```sh
node scripts/validate.cjs
node scripts/play.cjs
node --test
```

编辑语料时保留原编号和类别。基础语料每条一行。在 `stories.json` 里用 `start` 指向一条既有回执，`steps` 写两句连续的上诉答复。在 `scripts/play.template.html` 的 `programs` 中填写剧名与申诉缘由。修改模板、引擎或语料后运行上面三条命令，把重新生成的 `closed-source.html` 一起提交到自己的分支。

请把笑点落在仓库、按钮和流程上。提交前检查语义重复、语气、链接和可能触发通知的内容。维护流程见[验收手册](docs/OPERATIONS.md)。

## English

Open one playful issue. If the first receipt starts a story, wait for the bot to close your issue as **Not planned**. Reopen it or post a comment containing only `/appeal` in lowercase. Only the issue author can use the command. Both methods share two follow-ups. Wait for each reply before continuing. Ordinary comments have no effect. A separate appeal starts a new case.

The command does not work on PRs. A maintainer closes PRs manually without merging. Try the offline theater to see all 12 stories. Leave genuine corrections and the receipt ID at the [help desk](https://github.com/Show-o4210/ClosedSource/issues/1). Run the commands above with Node.js 22+ before maintaining a fork.
