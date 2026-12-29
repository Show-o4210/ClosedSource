const test = require('node:test');
const assert = require('node:assert/strict');
const { validate } = require('../scripts/validate.cjs');
const { choose } = require('../scripts/engine.cjs');
const corpus = require('../rejections.json');

test('release corpus passes content and structure checks', () => validate(corpus));
test('invalid data is rejected', () => {
  for (const patch of [{id:'cold-001'}, {category:'fake'}, {events:['reopened']},
    {text:'  '}, {text:'不！'}, {text:'@someone'}, {text:'<!-- marker -->'}, {text:'https://invalid'}]) {
    const copy = structuredClone(corpus);
    Object.assign(copy.replies[1], patch);
    assert.throws(() => validate(copy));
  }
});
test('all real categories and routes are reachable', () => {
  for (const kind of ['pr','issue']) {
    for (const title of ['bug','feature','appeal']) {
      assert.equal(choose(corpus.replies,{kind,title},new Set(),()=>0).category,title);
    }
    assert.equal(choose(corpus.replies,{kind,reopened:true}).category,'appeal');
    assert.equal(choose(corpus.replies,{kind},new Set(),()=>0).text,'不。');
  }
});
