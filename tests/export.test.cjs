'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { snapshot, writeSnapshot } = require('../scripts/export-public.cjs');
const root = path.resolve(__dirname, '..');
const config = '.github/ISSUE_TEMPLATE/config.yml';
const current = fs.readFileSync(path.join(root, config), 'utf8')
  .match(/url: https:\/\/github\.com\/([^/\s]+\/[^/\s]+)\/issues\/(\d+)/);
const target = current[1].toLowerCase() === 'example/bug-desk' ? 'example/desk' : 'example/bug-desk';
const desk = current[2] === '17' ? '83' : '17';

test('new public repository has its own links, desk number and workflow guards', () => {
  const files = snapshot(target, desk);
  const base = 'https://github.com/' + target;
  const read = name => files.get(name).toString();
  for (const [name, data] of files) {
    assert.ok(!name.split('/').includes('.git') && !path.isAbsolute(name));
    if (name.endsWith('.mp4') || name.endsWith('.webp')) continue;
    assert.ok(!data.includes('https://github.com/' + current[1] + '/'), name);
    if (name.startsWith('.github/ISSUE_TEMPLATE') || name === '.github/PULL_REQUEST_TEMPLATE.md' ||
        (name.endsWith('.md') && !name.startsWith('docs/'))) {
      assert.ok(data.includes(base + '/issues/' + desk), name);
    }
  }
  assert.ok(read(config).includes(base + '/blob/main/SECURITY.md'));
  assert.ok(read('README.md').includes(base + '/issues/new?template=bug.yml&title='));
  for (const key of ['reject', 'reject-pr']) {
    const yaml = read(key === 'reject' ? '.github/workflows/reject.yml' : 'docs/reject-pr.example.yml');
    assert.ok(yaml.includes("github.repository == '" + target + "'"));
    assert.ok(yaml.includes('!github.event.repository.fork'));
    assert.ok(yaml.includes('ref: refs/heads/${{ github.event.repository.default_branch }}'));
    assert.match(yaml, /persist-credentials: false/);
    assert.doesNotMatch(yaml, /pull_request\.head|allow-unsafe-pr-checkout|write-all/);
    if (key === 'reject') {
      assert.match(yaml, /issue_comment:/);
      assert.doesNotMatch(yaml, /pull_request_target:|pull-requests: write/);
    } else {
      assert.match(yaml, /pull_request_target:/);
      assert.doesNotMatch(yaml, /issue_comment:|issues: write/);
    }
  }
  assert.equal(read('closed-source.html'), require('../scripts/play.cjs').build());
  assert.ok(files.has('docs/save-complete.mp4'));
  assert.ok(files.has('tests/export.test.cjs'));
});

test('the public repository handles PRs manually and never grants PR write access to active workflows', () => {
  const dir = path.join(root, '.github/workflows');
  const active = fs.readdirSync(dir).filter(f => /\.ya?ml$/i.test(f)).sort();
  assert.deepEqual(active, ['reject.yml', 'validate.yml']);
  for (const file of active) {
    const yaml = fs.readFileSync(path.join(dir, file), 'utf8');
    assert.doesNotMatch(yaml, /pull_request(?:_target)?\s*:|pull-requests:\s*write|write-all/);
  }
});

test('export refuses malformed destinations, the source repo and existing folders', () => {
  for (const name of [current[1], current[1].toUpperCase(), '../repo', 'owner/.', 'a/b/c', "user/o'ops", 'o/test.git']) {
    assert.throws(() => snapshot(name, desk));
  }
  for (const number of ['0', '02', '-1', '1.5', '1/../2', 'undefined', '1\n']) {
    assert.throws(() => snapshot(target, number));
  }
  assert.throws(() => writeSnapshot(target, desk, root), {code:'EEXIST'});
});
