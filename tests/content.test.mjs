// SPDX-License-Identifier: MIT
// The rules for lesson text that a machine can check. It needs no runtime.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {COURSE} from '../content/course.mjs';
import {EXIT, WRITE} from '../content/system.mjs';
import {ATTEMPTS} from './attempts.mjs';

const units = [...COURSE.chapters.flatMap(chapter => [...chapter.lessons, chapter.task, chapter.practice, chapter.extra].filter(Boolean)), {title: 'Playground', program: COURSE.playground.blank}, ...COURSE.playground.challenges];
// Every piece of text in a lesson: [where, text]. Programs and patterns are not text.
const SKIP = new Set(['program', 'blank', 'code', 'output', 'source', 'message', 'out', 'mistake', 'folder', 'id', 'file', 'from', 'register', 'registers', 'phase', 'action', 'answer', 'value', 'expect', 'regs', 'name', 'key', 'kind', 'number']);
function* texts(item, where) {
  if (typeof item === 'string') yield [where, item];
  else if (Array.isArray(item)) for (const [i, part] of item.entries()) yield* texts(part, `${where}[${i}]`);
  else if (item && typeof item === 'object') for (const [key, part] of Object.entries(item)) if (!SKIP.has(key)) yield* texts(part, `${where}.${key}`);
}
const all = [...texts({...COURSE, repository: 0}, 'course')];

test('inline code names one thing and never starts a sentence', () => {
  assert.ok(all.length > 200);
  for (const [where, text] of all) {
    assert.equal(text.split('`').length % 2, 1, `${where}: a backtick is missing`);
    const alone = /^`[^`]+`$/.test(text);
    for (const [, code] of text.matchAll(/`([^`]+)`/g)) assert.ok(!/[ =()[\]{}|]/.test(code), `${where}: ${code}`);
    const marked = text.replace(/`[^`]+`/g, '\u0001');
    assert.ok(!/\u0001[.,;:]/.test(marked), `${where}: punctuation after code: ${text}`);
    if (!alone) assert.ok(!/(^|[.!?:]\s)\u0001/.test(marked), `${where}: starts with code: ${text}`);
    for (const sentence of marked.split(/(?<=[.!?])\s/)) assert.ok((sentence.match(/\u0001/g) ?? []).length <= 2, `${where}: more than two: ${sentence}`);
  }
});

test('sentences are short, with no dashes for punctuation', () => {
  for (const [where, text] of all) {
    assert.ok(!/[\u2013\u2014;]| - /.test(text), `${where}: ${text}`);
    for (const sentence of text.split(/(?<=[.!?:])\s/)) assert.ok(sentence.split(/\s+/).length <= 26, `${where}: ${sentence.split(/\s+/).length} words: ${sentence}`);
  }
});

test('no part of a lesson is given twice, so none is lost', () => {
  // In JavaScript the last of two equal names wins without a word.
  for (const name of fs.readdirSync(new URL('../content/chapter-1/', import.meta.url))) {
    const source = fs.readFileSync(new URL(`../content/chapter-1/${name}`, import.meta.url), 'utf8');
    for (const [item] of source.matchAll(/\{(?:value|phase|name): [^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g)) {
      const keys = [...item.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`]*`/g, '0').replace(/^\{|\{[^{}]*\}/g, ' ').matchAll(/(\w+):/g)].map(found => found[1]);
      assert.equal(new Set(keys).size, keys.length, `${name}: ${keys}: ${item.slice(0, 80)}`);
    }
  }
});

test('a phone shows every program line whole', () => {
  for (const unit of units) for (const program of [unit.program, unit.fix?.program].filter(Boolean)) {
    assert.ok(program.endsWith('\n') && !program.includes('\t'));
    for (const line of program.split('\n')) assert.ok(line.length <= 33, `${unit.title}: ${line}`);
  }
});

test('every lesson has all its parts', () => {
  for (const chapter of COURSE.chapters) for (const lesson of chapter.lessons) {
    const {question, fix} = lesson, where = lesson.id;
    for (const part of ['title', 'objective', 'intro', 'program', 'action', 'question', 'run', 'why', 'tries', 'takeaway', 'fix']) assert.ok(lesson[part]?.length ?? lesson[part], `${where}: ${part}`);
    assert.ok(['run', 'step'].includes(lesson.action));
    assert.ok(lesson.output || lesson.registers.length, `${where}: nothing to watch`);
    assert.ok(lesson.registers.length <= 4, `${where}: more registers than fit in a row on a phone`);
    assert.equal(question.choices.filter(choice => choice.right).length, 1, where);
    for (const choice of question.choices) assert.ok(choice.head.startsWith(`You chose ${choice.value[0].toLowerCase()}${choice.value.slice(1)}`) || choice.head.startsWith(`You chose ${choice.value}`), `${where}: ${choice.head}`);
    // What a choice shows must not give the answer away.
    for (const choice of question.choices) {
      const shows = choice.output ?? choice.label ?? choice.value;
      assert.ok(choice.output !== undefined || choice.label || /^Line \d+$/.test(choice.value), `${where}: ${choice.value} shows nothing`);
      assert.ok(shows.length < 75 && choice.head && choice.text && shows !== choice.text, `${where}: ${shows}`);
    }
    // Each wrong answer is a mistake that people really make.
    for (const choice of question.choices) assert.equal(Boolean(choice.mistake), !choice.right, `${where}: ${choice.value}`);
    assert.notEqual(fix.program, lesson.program);
    assert.ok(fix.general && fix.pass && fix.hints.length);
    assert.equal(lesson.program.split('\n').length <= 21, true);
    // The example must not be the answer: that can be copied without a thought.
    for (const change of ATTEMPTS[lesson.id].right) assert.notEqual(change.reduce((text, [from, to]) => text.replace(from, () => to), fix.program), lesson.program, `${where}: the example mends it`);
  }
});

test('hints are for the learner, and never hold the answer', () => {
  for (const unit of units.filter(unit => unit.fix)) if (unit.id !== '1.practice') for (const change of ATTEMPTS[unit.id].right) for (const [, answer] of change) {
    const line = answer.trim().split('\n')[0];
    if (!/\s/.test(line)) continue;
    for (const {text} of [...unit.fix.hints, {text: unit.fix.general}]) assert.ok(!text.replaceAll('`', '').includes(line), `${unit.id}: ${text}`);
  }
});

test("the system's numbers are in one place", () => {
  for (const file of fs.readdirSync(new URL('../content/chapter-1/', import.meta.url)))
    assert.ok(!new RegExp(`a7, (${WRITE}|${EXIT})\\b`).test(fs.readFileSync(new URL(`../content/chapter-1/${file}`, import.meta.url), 'utf8')), file);
});

test('numbers follow the order, and saved work does not depend on it', () => {
  const keys = units.map(unit => unit.key).filter(Boolean);
  assert.equal(new Set(keys).size, keys.length);
  for (const chapter of COURSE.chapters) for (const [i, lesson] of chapter.lessons.entries()) {
    assert.equal(lesson.number, `${chapter.number}.${i + 1}`);
    assert.ok(!/\d/.test(lesson.id), `${lesson.id}: a name with a number in it goes wrong when lessons move`);
  }
  // Text names a lesson as {name}. A number that somebody typed would stay behind.
  for (const name of fs.readdirSync(new URL('../content/', import.meta.url), {recursive: true}).filter(name => name.endsWith('.mjs')))
    assert.ok(!/[Ll]essons? \d/.test(fs.readFileSync(new URL(`../content/${name}`, import.meta.url), 'utf8')), name);
});
