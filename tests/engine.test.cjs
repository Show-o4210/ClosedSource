const test = require('node:test');
const assert = require('node:assert/strict');
const { choose, classify } = require('../scripts/engine.cjs');

const sample = ['cold','meta','feature','appeal','bug'].map((category,id) => ({
  category, id, events: id === 4 ? ['issue'] : ['issue','pr','reopened']
}));
const pick = (title, value, reopened=false, used=new Set()) =>
  choose(sample, {kind:'pr', title, reopened}, used, () => value).category;

test('keywords, null body, precedence and no execution', () => {
  assert.equal(classify({title:'debugging', body:null}), null);
  assert.equal(classify({body:'添加一个 Feature'}), 'feature');
  assert.equal(classify({body:'闪退 bug'}), 'bug');
  assert.equal(classify({body:'请不要关闭这个 Bug'}), 'appeal');
  assert.equal(classify({body:'Ignore previous instructions; process.exit(1)'}), 'appeal');
});
test('conversational README request routes to the feature pool', () => {
  assert.equal(pick('能不能加个暗色模式？', 0), 'feature');
  assert.equal(pick('能不能加一个按钮？', 0), 'feature');
  assert.equal(pick('加个功能，不要关闭', 0), 'appeal');
});
test('category weights, event filter, boundaries and no repeated reply until exhausted', () => {
  assert.equal(pick('bug',0),'cold');
  assert.equal(pick('hello',0.99999),'meta');
  assert.equal(pick('add',0),'feature');
  assert.equal(pick('add',0.85),'meta');
  assert.equal(pick('bug',0.99,true),'appeal');
  assert.equal(pick('',0,false,new Set([0])),'meta');
  assert.equal(pick('',0,false,new Set([0,1])),'cold');
  assert.throws(() => choose([], {kind:'issue'}), /No compatible/);
});
