![Closed Source · Open source. Closed issues.](docs/receipt.svg)

# Open source. Closed issues.

[中文](README.md) · [Get a rejection](https://github.com/Show-o4210/ClosedSource/issues/new/choose) · [Browse the receipts](https://github.com/Show-o4210/ClosedSource/issues?q=is%3Aissue%20is%3Aclosed)

> **You**　Can we have dark mode?<br>
> **Bot**　We’ve added it to the list of things we won’t be building.<br>
> **You**　`/appeal`<br>
> **Bot**　We’ve taken it off the list. Now there’s no plan at all.

Those are the first two acts of “Dark Mode.” **Actual replies are in Chinese.** Opening or reopening an issue or PR opts you into the joke. The bot replies and closes issues as “not planned.” A maintainer closes PRs manually without merging.

## Now showing · Save Complete

One dissertation. One crash. Two appeals. Guess what got saved.

[![A tiny crowned bug gets its own museum display case.](docs/museum.webp)](docs/save-complete.mp4?raw=true)

[Watch the 40-second short](docs/save-complete.mp4?raw=true) or [download the offline theater](closed-source.html?raw=true). Open the HTML file in a browser. No sign-in, installation or network access required. Press the yellow button twice to see both appeals, or use 选剧 to pick any of the 12 stories. Refresh to reset. The film and theater use Chinese text.

### How to see the next act

For the film’s story, put `[Museum]` or `【文物保护】` in a new issue title. If your first receipt starts [a story](stories.json) (for example, `bug-011`), wait until the bot closes your issue as **Not planned**.

- Reopen **the same issue** or, if you can’t reopen it, post a comment containing only `/appeal` in lowercase. Only the issue author can use this command.
- Both methods share the same two acts. Pick one method per act and wait for each reply before continuing. Ordinary comments have no effect. [A separate appeal](https://github.com/Show-o4210/ClosedSource/issues/new?template=appeal.yml) starts a new case.
- The command does not work on PRs. Try the offline theater to see every story without opening extra issues.

### Need a human?

- For real feedback, corrections and removal requests, **comment on [the human help desk](https://github.com/Show-o4210/ClosedSource/issues/1)**.
- For vulnerabilities or sensitive matters, [read SECURITY.md](SECURITY.md) before sharing anything.

## How the draw works

There are **1,024 receipts**. [1,000 base replies](rejections.json) span ten categories. [12 stories](stories.json) each add two follow-ups. On ordinary new submissions, English and Chinese keywords give appeals, bugs and features an 85% chance of a matching line. Otherwise the bot picks from seven general categories. When no follow-up is available, reopening draws from the appeal pool and `/appeal` has no effect. The bot avoids repeats in the selected pool until it runs out.

AI helped write the corpus offline. GitHub Actions runs Node.js with no model calls. Our target is to close 100% of eligible submissions. Check [issue runs](https://github.com/Show-o4210/ClosedSource/actions/workflows/reject.yml) for delays or failures.

Developers can rebuild the standalone file with `node scripts/play.cjs` on Node.js 22+. No dependencies or credentials required.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [MIT](LICENSE)
