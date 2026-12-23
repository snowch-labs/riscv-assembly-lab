// SPDX-License-Identifier: MIT
// node build.mjs: writes the site to out/site.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {COURSE} from './content/course.mjs';
import {chapterPage, extraPage, homePage, lessonPage, playgroundPage} from './layout.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));

// The committed pin, and the source block of the same release. Both are there or neither is.
function pinned() {
  const pin = JSON.parse(fs.readFileSync(path.join(root, 'runtime.json'))), file = path.join(root, 'runtime-block.html');
  const block = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const names = /data-runtime="([^"]+)"/.exec(block)?.[1], tag = pin.runtimes[0]?.tag;
  if (tag !== names) throw Error(`runtime.json pins ${tag ?? 'nothing'}, but runtime-block.html is for ${names ?? 'nothing'}. README.md says how to fill in both.`);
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

export function build(out, {pin, block} = pinned()) {
  fs.rmSync(out, {recursive: true, force: true});
  const write = (name, text) => {
    const file = path.join(out, name);
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, text);
  };
  const course = {...COURSE, block};
  fs.cpSync(path.join(root, 'src'), path.join(out, 'app'), {recursive: true});
  write('runtime.json', JSON.stringify(pin, null, 2) + '\n');
  write('LICENSE.txt', fs.readFileSync(path.join(root, 'LICENSE')));
  write('index.html', homePage(course));
  write(`${course.playground.folder}/index.html`, playgroundPage(course));
  for (const chapter of course.chapters) {
    write(`${chapter.folder}/index.html`, chapterPage(course, chapter));
    for (const unit of [...chapter.lessons, chapter.task, chapter.practice].filter(Boolean)) write(`${chapter.folder}/${unit.folder}/index.html`, lessonPage(course, chapter, unit));
    if (chapter.extra) write(`${chapter.folder}/${chapter.extra.folder}/index.html`, extraPage(course, chapter, chapter.extra));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  build(path.join(root, 'out/site'));
  console.log('out/site');
}
