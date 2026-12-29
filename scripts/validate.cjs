'use strict';
const assert = require('node:assert/strict');
const { categories } = require('./engine.cjs');
const storyBook = require('../stories.json');

function checkText(text, id, seen) {
  assert.equal(typeof text, 'string', id);
  assert.ok(text.trim() === text && text.length <= 180 && !/[@<>[\]\x00-\x1f\u200b-\u200f\u202a-\u202e\ufeff]|https?:|www\./i.test(text), id);
  const key = text.normalize('NFKC').toLowerCase().replace(/[\p{P}\s]/gu, '');
  assert.ok(key && !seen.has(key), id + ' ' + text);
  seen.add(key);
}

function validate({schema_version, replies}, book = storyBook) {
  assert.equal(schema_version, 1);
  assert.ok(Array.isArray(replies) && replies.length === 1000);
  const seen = new Set();
  const ids = new Set();
  for (const {id, category, events, text} of replies) {
    assert.ok(categories.includes(category), id);
    assert.equal(typeof id, 'string');
    assert.ok(new RegExp('^' + category + '-(00[1-9]|0[1-9][0-9]|100)$').test(id), id);
    assert.ok(!ids.has(id), id);
    ids.add(id);
    assert.ok(Array.isArray(events) && new Set(events).size === events.length &&
      events.some(e=>e==='issue'||e==='pr') &&
      events.every(e=>['issue','pr','reopened'].includes(e)), id);
    checkText(text, id, seen);
  }
  for (const category of categories) {
    assert.equal(replies.filter(r=>r.category===category).length,100);
  }
  assert.equal(book.schema_version, 1);
  assert.ok(Array.isArray(book.stories));
  const names = new Set(categories);
  const starts = new Set();
  for (const {id, start, steps} of book.stories) {
    assert.ok(typeof id === 'string' && /^[a-z]+$/.test(id) && !names.has(id), id);
    names.add(id);
    const opener = replies.find(r => r.id === start);
    assert.ok(opener && !starts.has(start) && opener.events.includes('reopened'), id);
    starts.add(start);
    assert.ok(Array.isArray(steps) && steps.length === 2, id);
    for (const text of steps) checkText(text, id, seen);
  }
  assert.equal(book.stories.find(s => s.id === 'museum')?.start, 'bug-011');
}
if (require.main === module) {
  validate(require('../rejections.json'));
  console.log('OK · 10 categories × 100 replies + ' + storyBook.stories.length + ' stories × 2 follow-ups');
}
module.exports = { validate };
