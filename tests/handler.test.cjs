const test = require('node:test');
const assert = require('node:assert/strict');
const { handle, proposal } = require('../scripts/handler.cjs');
const { api } = require('../scripts/api.cjs');

test('PR instructions and repository names never decide the proposal category', () => {
  const { classify } = require('../scripts/engine.cjs');
  const template = require('node:fs').readFileSync(require('node:path').join(
    __dirname, '../.github/PULL_REQUEST_TEMPLATE.md'), 'utf8');
  assert.equal(proposal(template).trim(), '');
  const wording = template.replace('https://github.com/', 'https://github.com/bug/feature/');
  assert.equal(classify({title:'校对标点', body:proposal(wording)}), null);
  assert.equal(classify({body:proposal(wording + '\n希望加个按钮')}), 'feature');
  assert.equal(classify({body:proposal('修复闪退\n' + wording)}), 'bug');
  assert.equal(proposal('普通说明'), '普通说明');
  assert.equal(proposal(null), '');
});

function setup(pr=false, corpus) {
  const item = { user:{type:'User',id:3}, state:'open', labels:[], title:'Hello', number:7,
    updated_at:'2026-12-29T01:00:00Z' };
  const event = { action:'opened', repository:{owner:{id:1}}, sender:{type:'User'},
    [pr?'pull_request':'issue']:item };
  const comments = [];
  const events = [];
  const writes = [];
  const replies = corpus ?? ['cold','appeal'].map(category => ({category, text:'test',
    id:category+'-001',events:['issue','pr','reopened']}));
  const data = {event,item,comments,events,writes};
  async function request(path, method='GET', body) {
    if (method==='GET') {
      if (path==='/issues/7') return item;
      if (path.startsWith('/issues/7/events?')) return events;
      if (path.startsWith('/issues/7/comments?')) return path.endsWith('=1') ?
        comments.slice(0,100) : comments.slice(100);
    }
    writes.push({path,method,body});
    if (method==='POST') {
      assert.equal(path,'/issues/7/comments');
      comments.push({user:{login:'github-actions[bot]',type:'Bot'}, ...body});
      data.afterPost?.();
      return comments.at(-1);
    }
    if (method==='PATCH') {
      if (data.fail) throw Error('close failed');
      return Object.assign(item,body);
    }
    throw Error('unexpected request');
  }
  data.run = (name=pr?'pull_request_target':'issues', payload=event) => handle(name,payload,request,replies);
  return data;
}
test('forged marker ignored, recovery finds original receipt on page two', async () => {
  const s=setup();
  s.comments.push(...Array(100).fill({user:s.item.user, body:'<!-- closed-source:v1:7:open -->'}));
  s.fail=true;
  await assert.rejects(s.run(),/close failed/);
  s.fail=false;
  assert.equal(await s.run(),'recovered');
  assert.equal(s.comments.length,101);
  assert.equal(s.item.state_reason,'not_planned');
  assert.equal(await s.run(),'skipped');
});
test('reopen selects appeal and previous run cannot close new round', async () => {
  const s=setup();
  await s.run();
  s.item.state='open';
  s.events.push({id:47,event:'reopened',created_at:s.item.updated_at});
  assert.equal(await s.run(),'stale');
  s.event.action='reopened';
  assert.equal(await s.run(),'closed');
  assert.match(s.comments[1].body,/appeal-001/);
  assert.match(s.comments[1].body,/v1:7:47/);
});

test('museum appeals follow trusted receipts across reruns, comments and title edits', async () => {
  for (const pr of [true, false]) {
    const s = setup(pr, require('../rejections.json').replies);
    s.item.title = '【文物保护】一保存就闪退';
    await s.run();
    assert.match(s.comments[0].body, /reply:bug-011/);
    assert.equal(s.comments[0].body.includes('/appeal'), !pr);
    const {user, body} = s.comments[0];
    s.comments.push({user:s.item.user, body:body.replace('bug-011','appeal-002')},
      {user, body:body.replace('v1:7:open','v1:8:47')}, {user, body:'<!-- reply:bug-003 -->'});
    s.item.title = '编辑过的标题';
    s.event.action = 'reopened';
    const reopen = id => {
      s.item.state = 'open';
      s.events.push({id,event:'reopened',created_at:s.item.updated_at});
    };
    reopen(47);
    s.fail = true;
    await assert.rejects(s.run(), /close failed/);
    s.fail = false;
    assert.equal(await s.run(), 'recovered');
    assert.equal(s.comments.length, 5);
    assert.match(s.comments.at(-1).body, /reply:museum-001/);
    assert.equal(s.comments.at(-1).body.includes('/appeal'), !pr);
    reopen(48);
    assert.equal(await s.run(), 'closed');
    assert.match(s.comments.at(-1).body, /reply:museum-002/);
    assert.ok(!s.comments.at(-1).body.includes('/appeal'));
    reopen(49);
    await s.run();
    assert.match(s.comments.at(-1).body, /reply:appeal-/);
  }
});

async function closedStory() {
  const s = setup(false, require('../rejections.json').replies);
  s.item.title = '[Museum]';
  await s.run();
  Object.assign(s.item, { locked:false, closed_by:s.comments[0].user, closed_at:s.item.updated_at });
  s.writes.length = 0;
  // Snapshot the webhook separately so a later edit or deletion can be tested.
  s.submit = (body='/appeal', user=s.item.user) => {
    const comment = { id:1000+s.comments.length, user, body, updated_at:'2026-12-29T01:01:00Z' };
    s.comments.push(comment);
    return structuredClone({...s.event, action:'created', sender:user, comment});
  };
  s.appeal = payload => s.run('issue_comment', payload);
  return s;
}

test('two separate author commands work on a closed issue, each only once and without PATCH', async () => {
  const s = await closedStory();
  s.comments.push(...Array(100).fill({ user:s.item.user, body:'留言' }));
  const first = s.submit();
  const burst = s.submit();
  assert.equal(await s.appeal(first), 'appealed');
  assert.match(s.comments.at(-1).body, /reply:museum-001/);
  assert.equal(s.comments.at(-1).body.split('/appeal').length, 2);
  assert.equal(await s.appeal(first), 'skipped');
  assert.equal(await s.appeal(burst), 'stale');
  const second = s.submit();
  assert.equal(await s.appeal(second), 'appealed');
  assert.match(s.comments.at(-1).body, /reply:museum-002/);
  assert.ok(!s.comments.at(-1).body.includes('/appeal'));
  assert.equal(await s.appeal(second), 'skipped');
  assert.equal(await s.appeal(s.submit()), 'skipped');
  assert.deepEqual(s.writes.map(w => w.method), ['POST','POST']);
  assert.equal(s.item.state, 'closed');
});

test('reopenings and comments advance one common story in either order', async () => {
  for (const commentFirst of [true, false]) {
    const s = await closedStory();
    const reopen = async () => {
      s.item.state = 'open';
      s.event.action = 'reopened';
      s.events.push({id:47,event:'reopened',created_at:s.item.updated_at});
      assert.equal(await s.run(), 'closed');
    };
    const comment = async () => assert.equal(await s.appeal(s.submit()), 'appealed');
    await (commentFirst ? comment : reopen)();
    assert.match(s.comments.at(-1).body, /reply:museum-001/);
    await (commentFirst ? reopen : comment)();
    assert.match(s.comments.at(-1).body, /reply:museum-002/);
    assert.equal(await s.appeal(s.submit()), 'skipped');
  }
});

test('only a new exact /appeal from the issue author counts', async () => {
  const s = await closedStory();
  for (const body of ['谢谢', '/Appeal', ' /appeal', '/appeal ', '/appeal\n', '/appeal #7', '> /appeal']) {
    assert.equal(await s.appeal(s.submit(body)), 'skipped');
  }
  assert.equal(await s.appeal(s.submit('/appeal', {type:'User',id:9})), 'skipped');
  assert.equal(await s.appeal(s.submit('/appeal', {type:'Bot',id:3})), 'skipped');
  for (const action of ['edited','deleted']) {
    assert.equal(await s.appeal({...s.submit(), action}), 'skipped');
  }
  const edited = s.submit();
  s.comments.at(-1).body = '撤销';
  assert.equal(await s.appeal(edited), 'stale');
  const removed = s.submit();
  s.comments.pop();
  assert.equal(await s.appeal(removed), 'stale');
  assert.equal(s.writes.length, 0);
});

test('appeal rechecks live issue state, ownership, bot closure and maintenance status', async () => {
  for (const patch of [
    { user:{type:'User',id:9} }, { locked:true }, { pull_request:{} }, { state:'open' },
    { state_reason:'completed' }, { closed_by:null }, { closed_by:{type:'User',id:1} },
    { closed_at:'2026-12-29T01:02:00Z' }, { labels:[{name:'maintenance'}] }
  ]) {
    const s = await closedStory();
    const event = s.submit();
    Object.assign(s.item, patch);
    assert.equal(await s.appeal(event), 'skipped');
    assert.equal(s.writes.length, 0);
  }
  const s = await closedStory();
  s.event.repository.owner = s.item.user;
  s.item.title = '[maintenance] 人工服务台';
  assert.equal(await s.appeal(s.submit()), 'skipped');
  assert.equal(s.writes.length, 0);
});

test('a command requires a prior matching bot-issued story opener in this thread', async () => {
  for (const kind of ['late','missing','user','unrelated','ordinary','partial','reopened']) {
    const s = await closedStory();
    const initial = s.comments[0];
    if (kind === 'partial') s.comments.push({ user:initial.user, body:'<!-- closed-source:v1:7:47 -->' });
    const event = s.submit();
    if (kind === 'late') s.comments.reverse();
    if (kind === 'missing') s.comments.shift();
    if (kind === 'user') initial.user = s.item.user;
    if (kind === 'unrelated') initial.body = initial.body.replace('v1:7:', 'v1:8:');
    if (kind === 'reopened') initial.body = initial.body.replace('v1:7:open', 'v1:7:47');
    if (kind === 'ordinary') initial.body = initial.body.replaceAll('bug-011', 'cold-001');
    assert.notEqual(await s.appeal(event), 'appealed');
    assert.equal(s.writes.length, 0);
  }
});

test('a partial bot receipt prevents a retry but cannot start a sequel', async () => {
  const s = setup(false, require('../rejections.json').replies);
  const user = {login:'github-actions[bot]', type:'Bot'};
  s.comments.push({user, body:'<!-- closed-source:v1:7:open -->'});
  assert.equal(await s.run(), 'recovered');
  assert.equal(s.comments.length, 1);
  s.item.state = 'open';
  s.event.action = 'reopened';
  s.events.push({id:47,event:'reopened',created_at:s.item.updated_at});
  s.comments.push({user, body:'<!-- closed-source:v1:7:46 -->\n<!-- reply:bug-011 -->'});
  await s.run();
  assert.match(s.comments.at(-1).body, /reply:appeal-/);
});

test('PR is only closed, never merged',async () => {
  const s=setup(true);
  assert.equal(await s.run(),'closed');
  assert.deepEqual(s.writes[1],{method:'PATCH',path:'/pulls/7',body:{state:'closed'}});
});
test('skip bot, unrelated event, trusted exemption and mid-run label',async () => {
  const s=setup();
  assert.equal(await s.run('issue_comment'),'skipped');
  s.event.sender.type='Bot';
  assert.equal(await s.run(),'skipped');
  s.event.sender.type='User';
  s.item.user.type='Bot';
  assert.equal(await s.run(),'skipped');
  s.item.user={id:1,type:'User'};
  s.item.title='[maintenance] test';
  assert.equal(await s.run(),'skipped');
  assert.equal(s.writes.length,0);
  s.item.user.id=4;
  s.afterPost=()=>s.item.labels.push({name:'maintenance'});
  assert.equal(await s.run(),'superseded');
  assert.equal(s.item.state,'open');
  assert.equal(await s.run(),'skipped');
});
test('bounded retries, 403 diagnostics and no blind POST retries',async () => {
  const waits=[];
  const sequence=[429,502,200,403,500,503,503,503];
  const call=api('owner/name','fake',async()=>new Response('{}',{status:sequence.shift()}),
    async ms=>waits.push(ms));
  await call('/ok');
  // A 429 without Retry-After waits for a minute.
  assert.deepEqual(waits,[60000,2000]);
  await assert.rejects(call('/private'), /403/);
  await assert.rejects(call('/comment','POST'), /500/);
  await assert.rejects(call('/error'), /503/);
  assert.equal(sequence.length,0);
});
