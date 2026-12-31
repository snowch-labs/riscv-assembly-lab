// SPDX-License-Identifier: MIT
// node build.mjs            writes the site to out/site
// node build.mjs offline    writes the one page that stands there while the course is offline
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {offlinePage} from './layout.mjs';
import {fileURLToPath} from 'node:url';
import {COURSE} from './content/course.mjs';
import {REFERENCE} from './content/manuals.mjs';
import {LIST, listCourseFiles} from './src/shell/course-files.mjs';
import {chapterPage, contents, extraPage, homePage, howPage, lessonPage, movedPage, playgroundPage, projectPage} from './layout.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));

// The committed pin, and the source block of the same release. Without a pin the block is not
// used, so emptying runtime.json is enough to take the course offline.
export function pinned(folder = root) {
  const pin = JSON.parse(fs.readFileSync(path.join(folder, 'runtime.json'))), file = path.join(folder, 'runtime-block.html');
  const block = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const names = /data-runtime="([^"]+)"/.exec(block)?.[1], tag = pin.runtimes[0]?.tag;
  if (!tag) return {pin, block: ''};
  if (tag !== names) throw Error(`runtime.json pins ${tag}, but runtime-block.html is for ${names ?? 'nothing'}. README.md says how to fill in both.`);
  return {pin, block};
}
// The same two, from a release that was only built, not published: the output folder of
// runtime-riscv's tools/release/make.py.
export function rehearsal(release) {
  const report = JSON.parse(fs.readFileSync(path.join(release, 'report.json'))), folder = fs.mkdtempSync(path.join(os.tmpdir(), 'riscv-pin-'));
  const pin = {runtimes: [{repository: 'snowch-labs/runtime-riscv', tag: report.tag, commit: report.commit, inventory_sha256: report.inventory_sha256,
    runtime_url: `https://snowch-labs.github.io/runtime-riscv/${report.version}/`}]};
  const file = path.join(folder, 'runtime.json'), check = (...args) => execFileSync('python3', ['-B', 'runtime_pin.py', args[0], path.join(release, 'release'), ...args.slice(1)],
    {cwd: root, env: {...process.env, RUNTIME_PIN: file}, encoding: 'utf8'});
  fs.writeFileSync(file, JSON.stringify(pin));
  return {pin, block: check('block'), check, version: report.version, done: () => fs.rmSync(folder, {recursive: true, force: true})};
}

// The name of the page that an old address leads to: a chapter, or a page of one.
export function movedTitle(course, to) {
  const [folder, page] = to.split('/'), chapter = course.chapters.find(item => item.folder === folder);
  const unit = page && [...chapter?.lessons ?? [], chapter?.task, chapter?.practice, chapter?.second].find(item => item?.folder === page);
  if (!chapter || page && !unit) throw Error(`An old address leads to ${to}, where there is no page.`);
  if (!unit) return `Chapter ${chapter.number}: ${chapter.title}`;
  return unit.kind === 'lesson' ? `${unit.number} ${unit.title}` : unit.kind === 'task' ? `Chapter task: ${unit.title}` : `More practice: ${unit.title}`;
}

export async function build(out, {pin, block} = pinned()) {
  fs.rmSync(out, {recursive: true, force: true});
  const write = (name, text) => {
    const file = path.join(out, name);
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, text);
  };
  const course = {...COURSE, block};
  fs.cpSync(path.join(root, 'src'), path.join(out, 'app'), {recursive: true});
  write('app/manuals-data.mjs', `export const REFERENCE = ${JSON.stringify(REFERENCE)};\n`);
  // The manual pages that the Manuals panel opens, as shared's platform/manuals built them. They are
  // served as they are committed: the licence check compares them with manuals/checksums.json.
  fs.cpSync(path.join(root, 'manuals'), path.join(out, 'manuals'), {recursive: true});
  write('runtime.json', JSON.stringify(pin, null, 2) + '\n');
  write('LICENSE.txt', fs.readFileSync(path.join(root, 'LICENSE')));
  write('index.html', homePage(course));
  write(`${course.how.folder}/index.html`, howPage(course));
  // The home page of all courses shows this number.
  const ready = course.chapters.length;
  write('course.json', JSON.stringify({chapters: {ready, planned: contents(course.plan, course.chapters).total - ready}}) + '\n');
  write(`${course.playground.folder}/index.html`, playgroundPage(course));
  for (const chapter of course.chapters) {
    write(`${chapter.folder}/index.html`, chapterPage(course, chapter));
    for (const unit of [...chapter.lessons, chapter.task, chapter.practice, chapter.second].filter(Boolean)) write(`${chapter.folder}/${unit.folder}/index.html`, lessonPage(course, chapter, unit));
    if (chapter.extra) write(`${chapter.folder}/${chapter.extra.folder}/index.html`, extraPage(course, chapter, chapter.extra));
  }
  for (const project of course.projects) write(`${project.key}/index.html`, projectPage(course, project));
  // A page that moved keeps its old address: a page there links on to the new one. It must not stand where a page is.
  for (const [from, to] of Object.entries(course.moved ?? {})) {
    const title = movedTitle(course, to);
    if (fs.existsSync(path.join(out, from, 'index.html'))) throw Error(`The old address ${from} has a page of its own.`);
    const up = '../'.repeat(from.split('/').length);
    write(`${from}/index.html`, movedPage(course, {to: `${up}${to}/`, up, title}));
  }
  // Each page names its styles and scripts with the version of all of them. Without that, a browser
  // may show a new page with styles that it still has from before.
  const names = () => fs.readdirSync(out, {recursive: true}).filter(name => fs.statSync(path.join(out, name)).isFile()).sort(), read = name => fs.readFileSync(path.join(out, name));
  const sums = createHash('sha256');
  for (const name of names()) if (/\.(css|m?js)$/.test(name)) sums.update(name).update(createHash('sha256').update(read(name)).digest());
  const mark = sums.digest('hex').slice(0, 12);
  for (const name of names()) if (name.endsWith('.html') && !name.startsWith('manuals/')) write(name, String(read(name)).replace(/(<link rel="stylesheet" href="|<script(?: type="module")? src=")([^"?]+)"/g, `$1$2?v=${mark}"`));
  // For the course without a connection: the worker, which serves only its own folder, and the list
  // of every file with its SHA-256. An empty or test pin has no list, because nothing can be saved then.
  write('sw.js', "self.COURSE_ID = 'riscv-assembly-lab';\nimportScripts('app/shell/course-worker.js');\n");
  if (pin.runtimes[0]?.runtime_url) write(LIST, JSON.stringify(await listCourseFiles(Object.fromEntries(names().map(name => [name, read(name)]))), null, 1) + '\n');
}

// GitHub Pages shows 404.html for every address that has no file.
export function offline(out) {
  fs.rmSync(out, {recursive: true, force: true});
  fs.mkdirSync(out, {recursive: true});
  for (const name of ['index.html', '404.html']) fs.writeFileSync(path.join(out, name), offlinePage(COURSE));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await (process.argv[2] === 'offline' ? offline : build)(path.join(root, 'out/site'));
  console.log('out/site');
}
