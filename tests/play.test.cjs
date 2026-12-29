'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { build } = require('../scripts/play.cjs');

test('the downloadable edition matches the current engine, template and corpus', () => {
  const path = require('node:path').join(__dirname, '../closed-source.html');
  const html = require('node:fs').readFileSync(path, 'utf8');
  assert.ok(html === build(), 'Refresh the offline edition with node scripts/play.cjs');
});

// Run the bundled script, including the real engine, against a small offline DOM.
function run(page = build()) {
  const nodes = new Map();
  function element() {
    return {
      style: {}, classList: { add() {}, remove() {} }, children: [],
      addEventListener(event, fn) { this[event] = fn; },
      focus() {}, setCustomValidity(value) { this.error = value; }, reportValidity() {},
      replaceChildren() { this.children = []; },
      append(...items) { this.children.push(...items); },
      prepend(item) { this.children.unshift(item); }
    };
  }
  for (const [, id] of page.matchAll(/\bid="([^"]+)"/g)) nodes.set(id, element());
  const get = id => nodes.get(id);
  const scripts = [...page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.length, 2);
  get('closed-source-data').textContent = scripts[0][1];
  vm.runInNewContext(scripts[1][1], { document: { getElementById: get, createElement: element } });
  return get;
}

test('offline screening plays three receipts, then normal appeals and replay', () => {
  const $ = run();
  assert.equal($('serial').textContent, 'bug-011');
  $('appeal').click();
  assert.equal($('serial').textContent, 'museum-001');
  $('new').click();
  assert.equal($('editor').hidden, false);
  $('new').click();
  $('appeal').click();
  assert.equal($('serial').textContent, 'museum-002');
  assert.equal($('history').children.length, 2);
  $('appeal').click();
  assert.match($('serial').textContent, /^appeal-/);
  $('replay').click();
  assert.equal($('serial').textContent, 'bug-011');
  assert.equal($('history').children.length, 0);
});

test('every episode can be selected and continues using its own real receipts', () => {
  const $ = run();
  const program = $('program');
  const { stories } = require('../stories.json');
  const { replies } = require('../rejections.json');
  const labels = new Set(), topics = new Set();
  assert.equal(program.children.length, stories.length);
  for (const option of program.children) {
    const arc = stories.find(s => s.id === option.value);
    assert.ok(arc);
    program.value = arc.id;
    program.change();
    assert.equal(program.value, '');
    assert.equal($('serial').textContent, arc.start);
    assert.equal($('answer').textContent, replies.find(r => r.id === arc.start).text);
    assert.equal($('history').children.length, 0);
    assert.equal($('edition').textContent, option.textContent);
    labels.add(option.textContent);
    topics.add($('topic').textContent);
    for (const step of arc.steps) {
      $('appeal').click();
      assert.equal($('answer').textContent, step);
    }
  }
  assert.equal(labels.size, stories.length);
  assert.equal(topics.size, stories.length);
});

test('offline submissions start a new issue and treat titles and corpus as plain text', () => {
  const payload = '</script><script>throw 42</script>$&';
  const $ = run(build([{ id:'service-001', category:'service', events:['issue'], text:payload },
    ...require('../rejections.json').replies.filter(r => r.id === 'bug-011')]));
  $('new').click();
  $('request').value = ' ';
  $('appeal').click();
  assert.ok($('request').error);
  $('request').value = payload;
  $('request').input();
  $('appeal').click();
  assert.equal($('topic').textContent, payload);
  assert.equal($('answer').textContent, payload);
  assert.equal($('archive').hidden, true);
});
