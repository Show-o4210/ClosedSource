'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/\r\n/g, '\n');

function build(replies = require('../rejections.json').replies, arcs = require('../stories.json')) {
  // Keep the engine verbatim in a small CommonJS wrapper. Treat both corpora as data.
  const engine = read('engine.cjs');
  if (/<\/script|<!--/i.test(engine)) throw new Error('Unsafe HTML delimiter in engine.cjs');
  const data = JSON.stringify({ replies, arcs }).replaceAll('<', '\\u003c');
  return read('play.template.html')
    .replace('/* ENGINE */', () => engine)
    .replace('/* CORPUS */', () => data);
}

if (require.main === module) {
  const output = path.resolve(process.argv[2] || 'closed-source.html');
  const page = build();
  if (fs.existsSync(output)) {
    const previous = fs.readFileSync(output, 'utf8');
    if (!previous.startsWith('<!doctype html>') || !previous.includes('id="closed-source-data">{')) {
      throw new Error('Destination is not a generated Closed Source page: ' + output);
    }
  }
  fs.writeFileSync(output, page);
  console.log(output);
}

module.exports = { build };
