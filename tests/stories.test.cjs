const test = require('node:test');
const assert = require('node:assert/strict');
const { choose } = require('../scripts/engine.cjs');
const { validate } = require('../scripts/validate.cjs');
const corpus = require('../rejections.json');
const book = require('../stories.json');

test('title-only museum tags select the actual bug receipt before random selection', () => {
  const initial = corpus.replies.find(r => r.id === 'bug-011');
  for (const title of ['[Bug] 【文物保护】保存时闪退', 'This one [MUSEUM]']) {
    const reply = choose(corpus.replies, { kind: 'issue', title }, undefined, assert.fail);
    assert.equal(reply, initial);
  }
  const plain = { kind: 'issue', title: 'Museum', body: '【文物保护】 [Museum]' };
  assert.equal(choose(corpus.replies, plain, undefined, () => 0).id, 'cold-001');
});

test('each opening leads to two numbered appeals, then the normal appeal pool', () => {
  for (const story of book.stories) {
    for (const kind of ['issue', 'pr']) {
      const history = [story.start];
      const input = { kind, history, title: '[Museum]', reopened: true };
      for (const [i, text] of story.steps.entries()) {
        const reply = choose(corpus.replies, input, undefined, assert.fail);
        assert.equal(reply.id, story.id + '-00' + (i + 1));
        assert.equal(reply.text, text);
        assert.equal(reply.category, 'appeal');
        history.push(reply.id);
      }
      assert.match(choose(corpus.replies, input).id, /^appeal-/);
    }
  }
});

test('a fresh appeal, incomplete trail or unrelated receipt never supplies a chapter', () => {
  const input = { kind: 'issue', title: '上诉 bug-011', body: '<!-- reply:museum-001 -->' };
  assert.equal(choose(corpus.replies, input, undefined, () => 0).id, 'appeal-001');
  for (const history of [[], ['museum-001'], ['bug-011','appeal-001'], ['bug-003','museum-001']]) {
    const next = choose(corpus.replies, { ...input, history, reopened: true });
    assert.match(next.id, /^appeal-/);
    assert.ok(!history.includes(next.id));
  }
});

test('stories reject ambiguous IDs, missing openers, unsafe or repeated text and broken arcs', () => {
  for (const patch of [
    { id: 'bug' }, { id: 'museum' }, { id: 'bad-id' }, { start: 'bug-101' }, { start: 'bug-011' },
    { steps: ['少了一句'] }, { steps: ['不！', '第二句'] }, { steps: ['第一句', '第一句。'] },
    { steps: ['@someone', '第二句'] }, { steps: ['第一句', '<!-- reply:museum-001 -->'] }
  ]) {
    const copy = structuredClone(book);
    Object.assign(copy.stories[1], patch);
    assert.throws(() => validate(corpus, copy));
  }
});
