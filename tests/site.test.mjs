// SPDX-License-Identifier: MIT
// What the published pages may hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {build, offline, pinned, rehearsal} from '../build.mjs';
import {plan} from '../src/home.mjs';
import {label} from '../src/machine.mjs';
import {COURSE} from '../content/course.mjs';
import {contents} from '../layout.mjs';

// The home page, and for each chapter its own page and one for each unit. Then the playground.
const PAGES = COURSE.chapters.reduce((sum, chapter) => sum + 1 + chapter.lessons.length + [chapter.task, chapter.practice, chapter.second, chapter.extra].filter(Boolean).length, 2);

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'riscv-site-test-'));
build(out);
const files = fs.readdirSync(out, {recursive: true, withFileTypes: true}).filter(item => item.isFile()).map(item => path.join(item.parentPath, item.name));
test.after(() => fs.rmSync(out, {recursive: true, force: true}));

test('no runtime file is in the site or the repository', () => {
  const root = new URL('..', import.meta.url).pathname;
  const kept = fs.readdirSync(root, {recursive: true}).filter(name => !/^(out|\.work|\.git|node_modules)(\/|$)/.test(name));
  for (const name of [...files, ...kept]) assert.ok(!/\.(wasm|gz|iso|bin|elf|o)$|(^|\/)(worker|engine|vm|rvemu)\.mjs$/.test(name), name);
});
test('every page says that programs cannot run yet, and asks nothing of other sites', () => {
  const pages = files.filter(name => name.endsWith('.html'));
  assert.equal(pages.length, PAGES);
  for (const name of pages) {
    const text = fs.readFileSync(name, 'utf8');
    if (!name.includes('on-linux')) assert.match(text, /[Pp]rograms cannot run here yet/, name);
    for (const [, address] of text.matchAll(/(?:src|<link[^>]*href)="([^"]+)"/g)) assert.ok(!/^(https?:)?\/\//.test(address), address);
    assert.ok(!/ style="|<style|onclick=/.test(text), name);
  }
});
test('every page has its own Source and licences: the two warnings first, then the runtime\'s block, and the link in the header', () => {
  const site = path.join(out, 'pinned'), block = '<div data-runtime="a-release">The files of a release</div>\n';
  build(site, {pin: {runtimes: [{tag: 'a-release'}]}, block});
  const pages = fs.readdirSync(site, {recursive: true}).filter(name => name.endsWith('.html'));
  assert.equal(pages.length, PAGES);
  for (const name of pages) {
    const text = fs.readFileSync(path.join(site, name), 'utf8'), [section] = /(?<=<section id="source-and-licences"[^>]*>\n)[^]*?(?=<\/section>)/.exec(text) ?? [''];
    assert.match(section, /^<p>Use trusted code only\. Keep secrets out of the guest\b/, name);
    assert.ok(section.includes(block), name);
    assert.match(text, /<header[^]*<a href="#source-and-licences"[^>]*>Source and licences<\/a>[^]*<\/header>/, name);
  }
});
test('with an empty pin the course goes offline: one page, at every address, that needs no other file', () => {
  const folder = path.join(out, 'offline');
  offline(folder);
  assert.deepEqual(fs.readdirSync(folder).sort(), ['404.html', 'index.html']);
  const [missing, text] = ['404.html', 'index.html'].map(name => fs.readFileSync(path.join(folder, name), 'utf8'));
  assert.equal(missing, text);
  assert.match(text, /<h1>RISC-V Assembly is not available now<\/h1>/);
  assert.ok(!/<script|<link| src=|href="(?!https:)/.test(text));
  // Emptying runtime.json is enough. The block of the last release may still be there.
  fs.writeFileSync(path.join(folder, 'runtime.json'), '{"runtimes": []}');
  fs.writeFileSync(path.join(folder, 'runtime-block.html'), '<div data-runtime="a-release"></div>');
  assert.deepEqual(pinned(folder), {pin: {runtimes: []}, block: ''});
  fs.writeFileSync(path.join(folder, 'runtime.json'), '{"runtimes": [{"tag": "another"}]}');
  assert.throws(() => pinned(folder), /pins another, but runtime-block\.html is for a-release/);
});
const release = process.env.RISCV_RELEASE;
test('with a release pinned, the pages pass the runtime release contract', {skip: !release && 'RISCV_RELEASE is not set'}, () => {
  const trial = rehearsal(release), site = new URL('../out/site', import.meta.url).pathname;
  build(site, trial);
  try {
    for (const {href, file} of [...trial.block.matchAll(/href="([^"]+)">([^<]+)<\/a>, /g)].map(([, href, file]) => ({href, file}))) assert.ok(label(file), `${file} has no plain name: ${href}`);
    assert.match(trial.check('html'), new RegExp(`All ${PAGES} pages pass`));
    // The check stops for any page that lacks a part of it, also for one with no Run button.
    for (const name of ['first-programs/stepping', 'first-programs/task', 'first-programs/more-practice', 'first-programs/on-linux', 'playground']) {
      const file = path.join(site, name, 'index.html'), whole = fs.readFileSync(file, 'utf8');
      for (const part of [trial.block, 'Use trusted code only. ', 'Keep secrets out of the guest', '<a href="#source-and-licences" data-source-link>Source and licences</a>']) {
        assert.equal(whole.split(part).length, 2, `${name}: ${part.slice(0, 40)}`);
        fs.writeFileSync(file, whole.replace(part, ''));
        assert.throws(() => trial.check('html'), error => error.stderr.includes(`${name}/index.html`), `${name} without ${part.slice(0, 40)}`);
      }
      fs.writeFileSync(file, whole);
    }
    assert.match(trial.check('site'), /holds no runtime file/);
  } finally { build(site); trial.done(); }
});
test('the home page has every chapter of the plan in order, and only a chapter with pages is a link', () => {
  const text = fs.readFileSync(path.join(out, 'index.html'), 'utf8'), planned = COURSE.plan.flatMap(part => part.chapters);
  const live = planned.filter(({folder}) => fs.existsSync(path.join(out, folder, 'index.html')));
  // Every live chapter is in the plan.
  assert.deepEqual(live.map(({folder}) => folder), COURSE.chapters.map(({folder}) => folder));
  assert.deepEqual([...text.matchAll(/<h4 id="chapter-\d+"><a href="([^"]+)\/">/g)].map(([, folder]) => folder), live.map(({folder}) => folder));
  const waiting = planned.map((item, i) => ({...item, number: i + 1})).filter(({folder}) => !live.some(item => item.folder === folder));
  assert.deepEqual([...text.matchAll(/<li><span class="n"><span class="visually-hidden">Chapter <\/span>(\d+)<\/span> <div class="what"><p><strong>([^<]+)<\/strong> <span class="planned-mark">Planned<\/span>/g)].map(([, number, title]) => [Number(number), title]),
    waiting.map(({number, title}) => [number, title]));
  for (const [list] of text.matchAll(/<ul class="planned">[^]*?<\/ul>/g)) assert.doesNotMatch(list, /<a\b|<button|tabindex|href|data-lesson|role=/);
  assert.equal(text.match(/<details class="part" open>/g).length, 1);
  assert.equal(text.match(/<details class="part"/g).length, COURSE.plan.length);
  assert.equal(text.match(/Part \d+ · Optional</g)?.length ?? 0, COURSE.plan.filter(part => part.optional).length);
  // The numbers in the text come from the plan. What is planned is not promised.
  const main = COURSE.plan.filter(part => !part.optional).flatMap(part => part.chapters).length, ready = live.length;
  assert.ok(text.includes(`Chapters 1 to ${main} are the main course. You can leave out every part marked “Optional”.`));
  if (ready < main - 1) assert.ok(text.includes(`The course is not complete yet: Chapters ${ready + 1} to ${main} are planned.`));
});
test('the plan alone says where the main course ends, and a wrong plan stops the build', () => {
  const chapter = folder => ({folder, title: 'A title', summary: 'One line.'}), live = [{number: 1, folder: 'one'}, {number: 2, folder: 'two'}];
  const plan = (...parts) => parts.map(([folders, optional]) => ({title: 'A part', summary: 'One line.', optional, chapters: folders.map(chapter)}));
  const {main, total, open} = contents(plan([['one', 'two', 'three']], [['four'], true]), live);
  assert.deepEqual([main, total, open], [3, 4, 0]);
  assert.throws(() => contents(plan([['one']]), live), /two is not in plan/);
  assert.throws(() => contents(plan([['two', 'one']]), live), /in course\.mjs and Chapter/);
  assert.throws(() => contents(plan([['one', 'two', 'two']]), live), /twice/);
  assert.throws(() => contents(plan([['one'], true], [['two']]), live), /is not optional/);
  assert.throws(() => contents([{title: 'A part', chapters: [chapter('one'), chapter('two'), {folder: 'three'}]}], live), /needs its title/);
});
test('the card starts the course, continues it, and knows the end', () => {
  assert.deepEqual(plan([false, false]), {state: 'start', next: 0, count: 0});
  assert.deepEqual(plan([true, false, true, false]), {state: 'continue', next: 1, count: 2});
  assert.deepEqual(plan([true, true]), {state: 'finished', next: null, count: 2});
});
test('a chapter task leads to more practice, and past it to the next chapter', () => {
  for (const [i, chapter] of COURSE.chapters.entries()) {
    const text = fs.readFileSync(path.join(out, chapter.folder, chapter.task.folder, 'index.html'), 'utf8'), next = COURSE.chapters[i + 1];
    assert.equal(text.split('Next: more practice (optional)</a>').length, 3);
    assert.equal(text.split(`<a href="../../${next?.folder}/">Or go on to Chapter ${next?.number}</a>`).length, next ? 3 : 1);
    if (!next) assert.doesNotMatch(text, /Or go on to/);
  }
});
test('the practice page leads on to the next chapter, or back to its own, and never to a first lesson', () => {
  for (const [i, chapter] of COURSE.chapters.entries()) {
    const text = fs.readFileSync(path.join(out, chapter.folder, (chapter.second ?? chapter.practice).folder, 'index.html'), 'utf8'), next = COURSE.chapters[i + 1];
    if (chapter.second) assert.match(fs.readFileSync(path.join(out, chapter.folder, chapter.practice.folder, 'index.html'), 'utf8'), /Next: more practice \(optional\)<\/a>/);
    const [, href, words] = /data-done[^]*?<a class="button" href="([^"]+)">([^<]+)</.exec(text);
    assert.deepEqual([href, words], next ? [`../../${next.folder}/`, `Next: Chapter ${next.number}: ${next.title}`] : ['../', `Back to Chapter ${chapter.number}`]);
    assert.ok(text.includes(`<a href="${href}">${words}</a></nav>`));
  }
});
test('course.json has the number of chapters for the home page of all courses, and the home page links there', () => {
  const {total} = contents(COURSE.plan, COURSE.chapters), ready = COURSE.chapters.length;
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'course.json'), 'utf8')), {chapters: {ready, planned: total - ready}});
  assert.match(fs.readFileSync(path.join(out, 'index.html'), 'utf8'), /<a href="\/">All courses<\/a><\/p>\n<\/main>/);
});
