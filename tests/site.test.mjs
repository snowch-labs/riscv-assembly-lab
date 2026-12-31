// SPDX-License-Identifier: MIT
// What the published pages may hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {build, offline, pinned, rehearsal} from '../build.mjs';
import {plan, progress} from '../src/home.mjs';
import {label} from '../src/machine.mjs';
import {MOVED as CARRIED} from '../src/records.mjs';
import {text as saveWords} from '../src/save-words.mjs';
import {readCourseFiles} from '../src/shell/course-files.mjs';
import {defaultRuntimeText, wholeCourseText} from '../src/shell/runtime-offline.mjs';
import {COURSE} from '../content/course.mjs';
import {contents} from '../layout.mjs';

// The home page, the page that says how the course works, and for each chapter its own page and one for each unit. Then the playground.
const PAGES = COURSE.chapters.reduce((sum, chapter) => sum + 1 + chapter.lessons.length + [chapter.task, chapter.practice, chapter.second, chapter.extra].filter(Boolean).length, 3 + COURSE.projects.length + Object.keys(COURSE.moved).length);
// The pages at old addresses, which lead on to new ones.
const MOVED = new Set(Object.keys(COURSE.moved).map(from => path.join(from, 'index.html')));

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'riscv-site-test-'));
await build(out);
const files = fs.readdirSync(out, {recursive: true, withFileTypes: true}).filter(item => item.isFile()).map(item => path.join(item.parentPath, item.name));
// The manual pages are fragments that the Manuals panel shows, not pages of the course.
const coursePage = name => name.endsWith('.html') && !path.relative(out, name).startsWith('manuals/');
test.after(() => fs.rmSync(out, {recursive: true, force: true}));

test('no runtime file is in the site or the repository', () => {
  const root = new URL('..', import.meta.url).pathname;
  const kept = fs.readdirSync(root, {recursive: true}).filter(name => !/^(out|\.work|\.git|node_modules)(\/|$)/.test(name));
  for (const name of [...files, ...kept]) assert.ok(!/\.(wasm|gz|iso|bin|elf|o)$|(^|\/)(worker|engine|vm|rvemu)\.mjs$/.test(name), name);
});
test('every page says that programs cannot run yet, and asks nothing of other sites', () => {
  const pages = files.filter(coursePage);
  assert.equal(pages.length, PAGES);
  for (const name of pages) {
    const text = fs.readFileSync(name, 'utf8');
    if (!name.includes('on-linux') && !MOVED.has(path.relative(out, name))) assert.match(text, /[Pp]rograms cannot run here yet/, name);
    for (const [, address] of text.matchAll(/(?:src|<link[^>]*href)="([^"]+)"/g)) assert.ok(!/^(https?:)?\/\//.test(address), address);
    assert.ok(!/ style="|<style|onclick=/.test(text), name);
  }
});
test('every page has its own Source and licences: the two warnings first, then the runtime\'s block, and the link in the header', async () => {
  const site = path.join(out, 'pinned'), block = '<div data-runtime="a-release">The files of a release</div>\n';
  await build(site, {pin: {runtimes: [{tag: 'a-release'}]}, block});
  const pages = fs.readdirSync(site, {recursive: true}).filter(name => name.endsWith('.html') && !name.startsWith('manuals/'));
  assert.equal(pages.length, PAGES);
  for (const name of pages) {
    const text = fs.readFileSync(path.join(site, name), 'utf8'), [section] = /(?<=<section id="source-and-licences"[^>]*>\n)[^]*?(?=<\/section>)/.exec(text) ?? [''];
    assert.match(section, /^<p>Use trusted code only\. Keep secrets out of the guest\b/, name);
    assert.ok(section.includes(block), name);
    // The link stands beside Run, on each page that has the button, and not in the header.
    assert.equal(/<div class="controls">(?:(?!<\/div>)[^])* data-run[ >](?:(?!<\/div>)[^])*<\/button><a class="source-link(?: source-row)?" href="#source-and-licences"[^>]*>Source and licences<\/a><\/div>/.test(text), / data-run[ >]/.test(text), name);
    assert.doesNotMatch(/<header[^]*<\/header>/.exec(text)[0], /source-and-licences/, name);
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
test('with a release pinned, the pages pass the runtime release contract', {skip: !release && 'RISCV_RELEASE is not set'}, async () => {
  const trial = rehearsal(release), site = new URL('../out/site', import.meta.url).pathname;
  await build(site, trial);
  try {
    for (const {href, file} of [...trial.block.matchAll(/href="([^"]+)">([^<]+)<\/a>, /g)].map(([, href, file]) => ({href, file}))) assert.ok(label(file), `${file} has no plain name: ${href}`);
    assert.match(trial.check('html'), new RegExp(`All ${PAGES} pages pass`));
    // The check stops for any page that lacks a part of it, also for one with no Run button.
    for (const name of ['first-programs/stepping', 'first-programs/task', 'first-programs/more-practice', 'first-programs/on-linux', 'playground']) {
      const file = path.join(site, name, 'index.html'), whole = fs.readFileSync(file, 'utf8');
      // The link may carry more classes than source-link, as the link in a step row does.
      const link = whole.match(/<a class="source-link[^"]*" href="#source-and-licences" data-source-link>Source and licences<\/a>/)?.[0] ?? '<a class="source-link" href="#source-and-licences" data-source-link>Source and licences</a>';
      for (const part of [trial.block, 'Use trusted code only. ', 'Keep secrets out of the guest', link]) {
        if (part.startsWith('<a ') && !/ data-run[ >]/.test(whole)) continue;
        assert.equal(whole.split(part).length, 2, `${name}: ${part.slice(0, 40)}`);
        fs.writeFileSync(file, whole.replace(part, ''));
        assert.throws(() => trial.check('html'), error => error.stderr.includes(`${name}/index.html`), `${name} without ${part.slice(0, 40)}`);
      }
      if (/ data-run[ >]/.test(whole)) {
        // Without the link no other name, tag or place of Run gets the page past the check.
        const bare = whole.replace(link, '');
        for (const run of [/( data-run[^>]*>)[^<]+/, / data-run(?=[ >])/, /<button([^>]* data-run[^>]*>[^<]*)<\/button>/]) {
          const changed = bare.replace(run, (all, one) => all.startsWith('<') ? `<a href="#"${one}</a>` : one ? one + 'Try it' : ' data-run hidden');
          assert.notEqual(changed, bare);
          fs.writeFileSync(file, changed);
          assert.throws(() => trial.check('html'), error => error.stderr.includes(`${name}/index.html`), `${name}: ${run}`);
        }
      }
      fs.writeFileSync(file, whole);
    }
    assert.match(trial.check('site'), /holds no runtime file/);
  } finally { await build(site); trial.done(); }
});
test('the home page answers the first question of a new learner with a link to its own page', () => {
  const home = fs.readFileSync(path.join(out, 'index.html'), 'utf8'), {folder, question} = COURSE.how;
  assert.ok(home.includes(`</p>\n<p class="how-link"><a href="${folder}/">${question}</a></p>\n<ul class="home-facts">`), 'right under the description');
  const page = fs.readFileSync(path.join(out, folder, 'index.html'), 'utf8');
  assert.ok(page.includes(`<h1>${question}</h1>`));
  for (const words of ['What is real', 'What is different', 'What makes this possible in a browser?', 'Where your work is kept']) assert.ok(page.includes(`<h2>${words}</h2>`), words);
  assert.match(page, /ha(s|ve) no part in this course/);
  assert.equal(page.match(/<li><strong>/g).length, COURSE.how.steps.length + COURSE.how.real.length + COURSE.how.different.length);
  // Every machine names a chapter of the plan, and says Planned until that chapter has pages.
  const machines = [...COURSE.how.machines.list, ...COURSE.how.desk?.list ?? []], inPlan = COURSE.plan.flatMap(part => part.chapters.map(chapter => chapter.folder));
  assert.deepEqual([...page.matchAll(/<p class="how-name"><strong>([^<]+)<\/strong>( <span class="how-planned">Planned<\/span>)?<\/p>/g)].map(([, name, planned]) => [name, Boolean(planned)]),
    machines.map(({name, chapter}) => { assert.ok(inPlan.includes(chapter), chapter); return [name, !COURSE.chapters.some(({folder}) => folder === chapter)]; }));
});
test('the home page has every chapter of the plan in order, and only a chapter with pages is a link', () => {
  const text = fs.readFileSync(path.join(out, 'index.html'), 'utf8'), planned = COURSE.plan.flatMap(part => part.chapters);
  const live = planned.filter(({folder}) => fs.existsSync(path.join(out, folder, 'index.html')));
  // Every live chapter is in the plan.
  assert.deepEqual(live.map(({folder}) => folder), COURSE.chapters.map(({folder}) => folder));
  assert.deepEqual([...text.matchAll(/<li><a href="([^"]+)\/" data-chapter="([^"]+)">/g)].map(([, href, folder]) => { assert.equal(href, folder); return folder; }), live.map(({folder}) => folder));
  const waiting = planned.map((item, i) => ({...item, number: i + 1})).filter(({folder}) => !live.some(item => item.folder === folder));
  assert.deepEqual([...text.matchAll(/<li><span class="home-planned"><span class="n"><span class="visually-hidden">Chapter <\/span>(\d+)<\/span> <span class="what">([^<]+)<\/span> <span class="state">Planned<\/span><\/span><\/li>/g)].map(([, number, title]) => [Number(number), title]),
    waiting.map(({number, title}) => [number, title]));
  assert.equal(text.match(/<details class="home-part" open>/g).length, 1);
  // Every part is in one list and has the same form, whether its chapters are ready or not.
  assert.deepEqual([...text.matchAll(/<summary><span><span class="home-label">Part (\d+)<\/span> <h3>([^<]+)<\/h3><\/span><\/summary>\n<p class="home-small">[^\n]+<\/p>\n<ol class="home-rows">/g)].map(([, number, title]) => [Number(number), title]),
    COURSE.plan.map(({title}, i) => [i + 1, title]));
  assert.equal(text.match(/<details class="home-part"/g).length, COURSE.plan.length);
  // The lessons are data here, in order, and each is a link on its chapter's page.
  const data = JSON.parse(/<script type="application\/json" data-course>([^<]*)<\/script>/.exec(text)[1]);
  assert.deepEqual(data.map(({folder, number}) => [folder, number]), COURSE.chapters.map(({folder, number}) => [folder, number]));
  for (const {folder, lessons} of data) {
    const page = fs.readFileSync(path.join(out, folder, 'index.html'), 'utf8');
    assert.deepEqual(lessons.map(({key, folder}) => [key, `${folder}/`]), [...page.matchAll(/<li data-lesson="([^"]+)"><a href="([^"]+)">/g)].map(([, key, href]) => [key, href]));
  }
  assert.doesNotMatch(text, /<li data-lesson/);
  // The optional parts stand last, under one word.
  assert.deepEqual(text.split('<p class="home-label home-optional">Optional</p>').map(piece => piece.split('<details class="home-part"').length - 1), [false, true].map(optional => COURSE.plan.filter(part => Boolean(part.optional) === optional).length));
  // What the course is for stands once, in the introduction.
  assert.doesNotMatch(text, /What you will learn/);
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
test('a chapter says how much of it is done', () => {
  assert.deepEqual([progress([false, false, false]), progress([true, false, false]), progress([true, true, true])], ['', '1 of 3 done', 'Done']);
});
test('a chapter task leads to more practice, and past it to the next chapter', () => {
  for (const [i, chapter] of COURSE.chapters.entries()) {
    const text = fs.readFileSync(path.join(out, chapter.folder, chapter.task.folder, 'index.html'), 'utf8'), next = COURSE.chapters[i + 1];
    assert.equal(text.split('Next: more practice (optional)</a>').length, 3);
    assert.equal(text.split(`<a class="past" href="../../${next?.folder}/">Or go on to Chapter ${next?.number}</a>`).length, next ? 3 : 1);
    if (!next) assert.doesNotMatch(text, /Or go on to/);
  }
});
test('the practice page leads on to the next chapter, or back to its own, and never to a first lesson', () => {
  for (const [i, chapter] of COURSE.chapters.entries()) {
    const text = fs.readFileSync(path.join(out, chapter.folder, (chapter.second ?? chapter.practice).folder, 'index.html'), 'utf8'), next = COURSE.chapters[i + 1];
    if (chapter.second) assert.match(fs.readFileSync(path.join(out, chapter.folder, chapter.practice.folder, 'index.html'), 'utf8'), /Next: more practice \(optional\)<\/a>/);
    const [, href, words] = /data-done[^]*?<a class="button primary" href="([^"]+)">([^<]+)</.exec(text);
    assert.deepEqual([href, words], next ? [`../../${next.folder}/`, `Next: Chapter ${next.number}: ${next.title}`] : ['../', `Back to Chapter ${chapter.number}`]);
    assert.ok(text.includes(`<a href="${href}">${words}</a></nav>`));
  }
});
test('course.json has the number of chapters for the home page of all courses, and the home page links there', () => {
  const {total} = contents(COURSE.plan, COURSE.chapters), ready = COURSE.chapters.length;
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'course.json'), 'utf8')), {chapters: {ready, planned: total - ready}});
  assert.match(fs.readFileSync(path.join(out, 'index.html'), 'utf8'), /<a href="\/">All courses<\/a><\/p>\n<\/main>/);
});
test('the part of Settings that saves the course has this course\'s words, and never speaks of Linux', () => {
  const all = {...defaultRuntimeText, ...wholeCourseText, ...saveWords, saved: saveWords.saved, status: {...defaultRuntimeText.status, ...saveWords.status}}, found = [];
  const look = (words, place) => { for (const [name, item] of Object.entries(words)) {
    if (typeof item === 'object') { look(item, `${place}${name}.`); continue; }
    if (/^set/.test(name)) continue;  // Add-ons: this runtime has none.
    const said = typeof item === 'function' ? String(item(2, 3, 4)) : item;
    if (/Linux|undefined|NaN/.test(said)) found.push(`${place}${name}: ${said}`);
  } };
  look(all, '');
  assert.deepEqual(found, []);
});
test('every page names its styles and scripts with one version, and the list for saving names every file', () => {
  const marks = new Set();
  for (const name of files.filter(coursePage)) {
    const rows = [...fs.readFileSync(name, 'utf8').matchAll(/<(?:link rel="stylesheet" href|script(?: type="module")? src)="([^"]+)"/g)];
    assert.ok(rows.length >= 7, name);
    for (const [, address] of rows) marks.add(/\?v=([0-9a-f]{12})$/.exec(address)?.[1]);
  }
  assert.equal(marks.size, 1);
  assert.ok(![...marks].includes(undefined));
  const list = readCourseFiles(JSON.parse(fs.readFileSync(path.join(out, 'course-files.json'))));
  assert.deepEqual(list.files.map(({path}) => path).sort(), files.map(name => path.relative(out, name)).filter(name => !['sw.js', 'course-files.json'].includes(name)).sort());
  // The worker keeps this course's files under the name that Settings uses.
  assert.match(fs.readFileSync(path.join(out, 'sw.js'), 'utf8'), /^self\.COURSE_ID = 'riscv-assembly-lab';\nimportScripts\('app\/shell\/course-worker\.js'\);\n$/);
});

test('a done mark carries over only from an old address that leads to the same page', () => {
  for (const [from, to] of Object.entries(CARRIED)) assert.equal(COURSE.moved[from], to, from);
});
test('the manual set is served as it is committed, and each entry with a page names a page and a part of it that the set has', async () => {
  const root = new URL('..', import.meta.url).pathname, committed = fs.readdirSync(path.join(root, 'manuals'), {recursive: true}).filter(name => fs.statSync(path.join(root, 'manuals', name)).isFile()).sort();
  assert.deepEqual(files.map(name => path.relative(out, name)).filter(name => name.startsWith('manuals/')).map(name => name.slice('manuals/'.length)).sort(), committed);
  for (const name of committed) assert.ok(fs.readFileSync(path.join(root, 'manuals', name)).equals(fs.readFileSync(path.join(out, 'manuals', name))), name);
  const index = JSON.parse(fs.readFileSync(path.join(root, 'manuals/index.json'))), {CALLS} = await import('../content/manuals.mjs');
  const anchors = Object.fromEntries(index.pages.map(page => [page.id, new Set(page.anchors.map(({id}) => id))]));
  const withPage = CALLS.filter(call => call.page);
  assert.deepEqual(withPage.map(({id}) => id), ['write', 'clone', 'wait4']);
  for (const {id, page, anchor, docs} of withPage) {
    assert.ok(anchors[page]?.has(anchor), `${id}: the set has no ${page} at ${anchor}`);
    assert.equal(docs, undefined, `${id}: an entry with a page in the set does not link man7.org`);
  }
});
