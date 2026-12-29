'use strict';
const { stories } = require('../stories.json');

const general = ['cold', 'service', 'bureaucracy', 'sarcasm', 'philosophy', 'technical', 'meta'];
const categories = [...general, 'bug', 'feature', 'appeal'];

function classify({ title = '', body = '', reopened }) {
  const text = title + '\n' + (body ?? '');
  if (reopened || /上诉|申诉|重开|复议|(?:不要|别|勿|不许|禁止).{0,8}关|忽略.{0,8}指令|提示词|\b(?:appeal|reopen|ignore|prompt)\b|(?:do not|don['’]t|never)\s+close/i.test(text)) return 'appeal';
  if (/报错|故障|崩溃|闪退|异常|缺陷|错误|修复|失效|出错|坏了|\b(?:bugs?|crash(?:es|ed)?|errors?|broken|fix)\b/i.test(text)) return 'bug';
  if (/功能|新增|增加|加(?:一?个|一下|点)|建议|需求|希望|支持|添加|\b(?:features?|add|enhancement|support|request)\b/i.test(text)) return 'feature';
  return null;
}

// Only a complete, ordered run of receipts from this thread can advance a story.
function storyReply(eligible, { title = '', reopened, history = [] }) {
  if (!reopened) {
    if (!/【文物保护】|\[museum\]/i.test(title)) return;
    const museum = stories.find(s => s.id === 'museum');
    return eligible.find(r => r.id === museum.start);
  }
  if (history.length !== 1 && history.length !== 2) return;
  const story = stories.find(s => s.start === history[0]);
  if (!story || !eligible.some(r => r.id === story.start)) return;
  if (history.length === 2 && history[1] !== story.id + '-001') return;
  return {
    id: story.id + (history.length === 1 ? '-001' : '-002'),
    category: 'appeal', events: ['issue','pr','reopened'],
    text: story.steps[history.length - 1]
  };
}

function choose(replies, input, used = new Set(input.history), random = Math.random) {
  const category = classify(input);
  const eligible = replies.filter(r => r.events.includes(input.kind) &&
    (!input.reopened || r.events.includes('reopened')));
  const chapter = storyReply(eligible, input);
  if (chapter && !used.has(chapter.id)) return chapter;
  const specific = eligible.filter(r => category && r.category === category);
  const common = eligible.filter(r => general.includes(r.category));
  const prefer = specific.length && (!common.length || input.reopened || random() < 0.85);
  const pool = prefer ? specific : common;
  if (!pool.length) throw new Error('No compatible reply');
  const unseen = pool.filter(r => !used.has(r.id));
  const choices = unseen.length ? unseen : pool;
  return choices[Math.floor(random() * choices.length)];
}

module.exports = { categories, classify, choose, storyReply };
