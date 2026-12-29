'use strict';
// Export reviewed working-tree content only. Do not copy a clone or carry over Git refs.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const files = [
  '.gitattributes', 'LICENSE', 'README.md', 'README.en.md', 'CONTRIBUTING.md',
  'CODE_OF_CONDUCT.md', 'SECURITY.md', 'closed-source.html', 'rejections.json', 'stories.json',
  'docs/OPERATIONS.md', 'docs/receipt.svg', 'docs/museum.webp', 'docs/save-complete.mp4',
  '.github/PULL_REQUEST_TEMPLATE.md',
  ...['appeal','bug','config','feature','hello'].map(name => '.github/ISSUE_TEMPLATE/' + name + '.yml'),
  'docs/reject-pr.example.yml',
  ...['reject','validate'].map(name => '.github/workflows/' + name + '.yml'),
  'scripts/play.template.html',
  ...['api','engine','handler','play','validate','export-public'].map(name => 'scripts/' + name + '.cjs'),
  ...['corpus','engine','handler','play','stories','export'].map(name => 'tests/' + name + '.test.cjs'),
];

function read(name) {
  const file = path.join(root, name);
  if (!fs.lstatSync(file).isFile() || fs.realpathSync(file) !== file)
    throw new Error('Expected an ordinary file inside the project: ' + name);
  return fs.readFileSync(file);
}

function snapshot(repository, desk) {
  if (!/^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9_.-]{1,100}$/.test(repository) ||
      /\/\.{1,2}$|\.git$/i.test(repository) || !/^[1-9]\d*$/.test(desk) || !Number.isSafeInteger(+desk)) {
    throw new Error('Expected OWNER/REPO and a positive help desk issue number.');
  }
  const link = /url: https:\/\/github\.com\/([^/\s]+\/[^/\s]+)\/issues\/(\d+)\s*$/m;
  const source = read('.github/ISSUE_TEMPLATE/config.yml').toString().match(link);
  if (!source) throw new Error('Missing help desk link in config.yml');
  const [, oldRepo, oldDesk] = source;
  if (repository.toLowerCase() === oldRepo.toLowerCase())
    throw new Error('The public repository needs a different name or owner.');
  const oldBase = 'https://github.com/' + oldRepo + '/';
  const newBase = 'https://github.com/' + repository + '/';
  const output = new Map();
  for (const file of files) {
    const data = read(file);
    if (/\.(webp|mp4)$/.test(file)) {
      output.set(file, data);
      continue;
    }
    let text = data.toString('utf8').replace(/\r\n/g, '\n');
    if (file === '.github/workflows/reject.yml' || file === 'docs/reject-pr.example.yml') {
      const guard = "github.repository == '" + oldRepo + "'";
      if (text.split(guard).length !== 2) throw new Error('Unexpected workflow guard in ' + file);
      text = text.replace(guard, "github.repository == '" + repository + "'");
    }
    if (/\.(md|yml)$/.test(file)) {
      text = text.replaceAll(oldBase, newBase).replace(/(https:\/\/github\.com\/[^/\s]+\/[^/\s]+\/issues\/)(\d+)(?=[)\s]|$)/g,
        (all, prefix, id) => prefix === newBase + 'issues/' && id === oldDesk ? prefix + desk : all);
    }
    if (text.includes(oldBase) || text.includes("github.repository == '" + oldRepo + "'") ||
        /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text)) {
      throw new Error('Review repository reference or email in ' + file);
    }
    output.set(file, Buffer.from(text));
  }
  return output;
}

function writeSnapshot(repository, desk, destination) {
  const output = snapshot(repository, desk);
  const dir = path.resolve(destination);
  // Require a new directory. Never merge into an existing checkout.
  fs.mkdirSync(dir);
  for (const [name, data] of output) {
    const filename = path.join(dir, name);
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    fs.writeFileSync(filename, data, { flag:'wx' });
  }
  return output.size;
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.length !== 3 || !args[2])
      throw new Error('Usage: node scripts/export-public.cjs OWNER/REPO HELP_DESK_NUMBER NEW_DIRECTORY');
    const count = writeSnapshot(...args);
    console.log('Exported ' + count + ' files for ' + args[0] + ' to ' + path.resolve(args[2]));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { snapshot, writeSnapshot };
