'use strict';
const { choose, storyReply } = require('./engine.cjs');
const { api } = require('./api.cjs');
const fs = require('node:fs');

async function list(request, path) {
  const all = [];
  for (let page = 1; ; page++) {
    const items = await request(path + '?per_page=100&page=' + page);
    all.push(...items);
    if (items.length < 100) return all;
  }
}

function exempt(item, owner, state = 'open') {
  return item.state !== state || item.user.type !== 'User' ||
    item.labels.some(l => l.name === 'maintenance') ||
    (item.user.id === owner && /^\[maintenance\]/i.test(item.title));
}

function actionsBot(user) {
  return user?.login === 'github-actions[bot]' && user.type === 'Bot';
}

function marker(number, key) {
  return '<!-- closed-source:v1:' + number + ':' + key + ' -->';
}

function receipt(comment, number) {
  const match = comment.body?.match(/<!-- closed-source:v1:(\d+):(open|\d+|comment-\d+) -->\r?\n<!-- reply:([a-z]+-\d{3}) -->\s*$/);
  if (match && match[1] === String(number)) return { round: match[2], id: match[3] };
}

function nextAct(replies, history) {
  const eligible = replies.filter(r => r.events.includes('issue') && r.events.includes('reopened'));
  return storyReply(eligible, { reopened: true, history });
}

function sendReceipt(request, number, key, reply, canAppeal) {
  const hint = canAppeal ? '\n\n工单作者可在办结后单独留言 `/appeal`，继续本案。' : '';
  const body = reply.text + hint + '\n\n<sub>Closed Source · ' + reply.id +
    ' · 自动回执 / Automated reply</sub>\n\n' + marker(number, key) + '\n<!-- reply:' + reply.id + ' -->';
  return request('/issues/' + number + '/comments', 'POST', { body });
}

function command(comment, author) {
  return comment?.body === '/appeal' && comment.user?.type === 'User' && comment.user.id === author;
}

// Repository names and help links in the PR template may themselves contain keywords.
function proposal(body) {
  if (!body) return '';
  const start = '<!-- closed-source:instructions -->';
  const end = '<!-- /closed-source:instructions -->';
  const from = body.indexOf(start);
  const to = body.indexOf(end, from + start.length);
  if (from < 0 || to < 0) return body;
  return body.slice(0, from) + '\n' + body.slice(to + end.length);
}

async function appeal(event, request, replies) {
  const { issue, comment, sender } = event;
  if (event.action !== 'created' || !issue || issue.pull_request || issue.locked ||
      issue.state !== 'closed' || !issue.closed_at || sender?.type !== 'User' ||
      !Number.isSafeInteger(sender.id) || sender.id !== issue.user?.id ||
      !command(comment, sender.id) || !Number.isSafeInteger(comment.id)) return 'skipped';

  const n = issue.number;
  const root = '/issues/' + n;
  const key = 'comment-' + comment.id;
  const thread = await list(request, root + '/comments');
  const index = thread.findIndex(c => c.id === comment.id);
  if (!command(thread[index], sender.id) || thread[index].updated_at !== comment.updated_at) return 'stale';
  // A command must follow the latest receipt. A burst before the next act counts only once.
  const ids = [];
  for (const [i, c] of thread.entries()) {
    if (!actionsBot(c.user)) continue;
    if (c.body?.includes(marker(n, key))) return 'skipped';
    const prior = receipt(c, n);
    if (!prior) {
      // A damaged receipt is not permission to repeat the previous act.
      if (c.body?.includes('<!-- closed-source:v1:' + n + ':')) return 'skipped';
      continue;
    }
    if (i > index) return 'stale';
    if ((prior.round === 'open') !== (ids.length === 0)) return 'skipped';
    ids.push(prior.id);
  }
  const reply = nextAct(replies, ids);
  if (!reply) return 'skipped';

  const live = await request(root);
  if (exempt(live, event.repository.owner.id, 'closed') || live.user.id !== sender.id ||
      live.pull_request || live.locked !== false || live.state_reason !== 'not_planned' ||
      !actionsBot(live.closed_by) || live.closed_at !== issue.closed_at) return 'skipped';
  await sendReceipt(request, n, key, reply, nextAct(replies, [...ids, reply.id]));
  return 'appealed';
}

async function handle(name, event, request, replies) {
  if (name === 'issue_comment') return appeal(event, request, replies);
  const pr = name === 'pull_request_target';
  const item = pr ? event.pull_request : event.issue;
  if ((!pr && name !== 'issues') || !item || !['opened','reopened'].includes(event.action) ||
      event.sender?.type !== 'User' || item.user.type !== 'User') return 'skipped';
  const n = item.number;
  const root = '/issues/' + n;
  const owner = event.repository.owner.id;
  const reopened = event.action === 'reopened';
  const live = await request(root);
  if (exempt(live, owner)) return 'skipped';

  // An edit changes updated_at. The timeline ID, in contrast, names one reopening.
  async function round() {
    const events = await list(request, root + '/events');
    const last = events.filter(e => e.event === 'reopened').at(-1);
    if (!reopened) return last ? null : 'open';
    if (!last) throw new Error('Reopening not visible yet. Re-run this job.');
    if (Date.parse(last.created_at) > Date.parse(item.updated_at)) return null;
    return String(last.id);
  }
  const key = await round();
  if (!key) return 'stale';
  const comments = (await list(request, root + '/comments')).filter(c => actionsBot(c.user));
  // A round marker alone prevents duplicate posts. Only complete receipts advance the story.
  const previous = comments.some(c => c.body?.includes(marker(n, key)));
  if (!previous) {
    const history = comments.map(c => receipt(c, n)).filter(Boolean);
    const ids = history.map(r => r.id);
    const trail = history[0]?.round === 'open' ? ids : [];
    const reply = choose(replies, { title: live.title, body: pr ? proposal(live.body) : live.body,
      kind: pr ? 'pr' : 'issue', reopened,
      history: trail }, new Set(ids));
    const hint = !pr && !live.locked && (!reopened || trail.length) && nextAct(replies, [...trail, reply.id]);
    await sendReceipt(request, n, key, reply, hint);
  }
  if (exempt(await request(root), owner) || await round() !== key) return 'superseded';
  const result = pr
    ? await request('/pulls/' + n, 'PATCH', { state: 'closed' })
    : await request(root, 'PATCH', { state: 'closed', state_reason: 'not_planned' });
  if (result.state !== 'closed' || (pr ? result.merged : result.state_reason !== 'not_planned'))
    throw new Error('Unexpected close result');
  return previous ? 'recovered' : 'closed';
}

if (require.main === module) {
  const env = process.env;
  handle(env.GITHUB_EVENT_NAME, JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH, 'utf8')),
    api(env.GITHUB_REPOSITORY, env.GITHUB_TOKEN), require('../rejections.json').replies)
    .then(status => console.log('Result:', status))
    .catch(err => { console.error(err.message); process.exitCode = 1; });
}
module.exports = { handle, proposal };
