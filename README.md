![Closed Source · Open source. Closed issues.](docs/receipt.svg)

# 代码是开源的，Issue 是关闭的。

[English](README.en.md) · [看 40 秒短片](docs/save-complete.mp4?raw=true) · [下载离线剧场](closed-source.html?raw=true) · [领一张拒绝回执](https://github.com/Show-o4210/ClosedSource/issues/new/choose)

> **你**　能不能加个暗色模式？<br>
> **机器人**　我们已经将其加入不开发计划。<br>
> **你**　`/appeal`<br>
> **机器人**　已从不开发计划中划掉。现在连计划都没有了。

这是「暗色模式」的前两幕。想知道计划还能不能抢救一下，去[离线剧场](#本地领一张)选剧。

## 本期展品 · 保存成功

一篇毕业论文，一次闪退，两份上诉书。请猜猜最后保存了什么。

[![《保存成功》片段。闪退虫戴上王冠，住进了博物馆的玻璃罩。](docs/museum.webp)](docs/save-complete.mp4?raw=true)

**[播放或下载短片](docs/save-complete.mp4?raw=true)** · 40 秒 · 720p · 中文动画与原创配乐

想亲自打这场官司，打开[离线剧场](#本地领一张)，按两次上诉。也可以[提交同款故障单](https://github.com/Show-o4210/ClosedSource/issues/new?template=bug.yml&title=%5BMuseum%5D%20%E4%B8%80%E4%BF%9D%E5%AD%98%E5%B0%B1%E9%97%AA%E9%80%80)，标题保留 `[Museum]` 或 `【文物保护】`。

### 怎么看续集？

如果第一张回执的编号是[故事开场](stories.json)之一（例如 `bug-011`），等机器人以 **Not planned** 关闭你提交的 Issue，再回到**原帖**上诉。

- 可以重开原帖。没有重开权限也能玩，单独发一条评论，内容只写小写的 `/appeal`。这条指令仅限发帖人使用。
- 两种方式共用进度，每次选一种，等收到回执再继续。第一回看二审，第二回看终审。普通留言不会触发剧情，另开上诉单另算一案。
- PR 不接受评论上诉。想看全套故事，去离线剧场选剧就好，不必反复开单。

## 欢迎贡献

这是个开源玩笑。你提交 Issue，机器人挑一句中文回复，按「不计划处理」关闭。PR 由维护者手动关闭，不合并。**提交即参与，请别带着真需求排这条队。**

| 你想做什么 | 去哪儿办 |
| --- | --- |
| 看看 Bug 能否转正 | [报告故障](https://github.com/Show-o4210/ClosedSource/issues/new?template=bug.yml) |
| 给未来画饼 | [提出需求](https://github.com/Show-o4210/ClosedSource/issues/new?template=feature.yml) |
| 对结果不服，想另起一案 | [提交独立上诉](https://github.com/Show-o4210/ClosedSource/issues/new?template=appeal.yml) |
| 只想打个招呼 | [随便说说](https://github.com/Show-o4210/ClosedSource/issues/new?template=hello.yml) |
| 真的发现问题、需要纠错或下架 | **[人工服务台](https://github.com/Show-o4210/ClosedSource/issues/1)**，在原帖留言 |
| 涉及安全漏洞或敏感信息 | **[先看安全说明](SECURITY.md)**，请勿公开细节 |

## 这次是谁拒绝了我？

本处共有 **1,024 张回执**。基础库存是 [10 类各 100 张](rejections.json)，另有 [12 个故事各 2 张续集](stories.json)。回执底部有编号，例如 `bug-011`。创作时用过 AI，运行时只用 GitHub Actions、Node.js 和本地语料，不调用模型。

普通新单按中英文关键词识别上诉、Bug 和功能请求。命中后有 85% 的机会从对应类别抽取，其余从冷漠、客服、官僚、阴阳怪气、哲学、技术和自嘲七类里选。没有续集时，重开会从上诉类抽取，尽量不重复。此时 `/appeal` 不再发回执。[围观往期回执](https://github.com/Show-o4210/ClosedSource/issues?q=is%3Aissue%20is%3Aclosed)

**目标拒绝率 100%**。人工服务台和维护事项除外。Actions 可能排队或失败，实际结果请看[Issue 运行记录](https://github.com/Show-o4210/ClosedSource/actions/workflows/reject.yml)。

## 本地领一张

下载 [closed-source.html](closed-source.html?raw=true) 后用浏览器打开。若 GitHub 显示源码，请点 **Download raw file**。一个文件就能玩，不用登录，不用安装，也不会发出网络请求。刷新后会清空本页记录。

- **我要上诉**　继续当前剧情，终审后回到普通上诉。
- **选剧**　直接挑选 12 个故事。建议试试「转接人工」，椅子有自己的想法。
- **换一单**　写下你想让机器人拒绝的事。

喜欢命令行的话，用 Node.js 22 或更新版本在仓库根目录抽一张。

```sh
node -e "console.log(require('./scripts/engine.cjs').choose(require('./rejections.json').replies, {kind:'issue', title:'我想上诉'}).text)"
```

[贡献指南](CONTRIBUTING.md) · [行为准则](CODE_OF_CONDUCT.md) · [维护与验收](docs/OPERATIONS.md) · [MIT 许可证](LICENSE)

*欢迎 Fork。那可能是你的改动离合并最近的一次。*
