// SPDX-License-Identifier: MIT
// node build.mjs [FOLDER]: writes the site to out/site, or to FOLDER.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {COURSE} from './content/course.mjs';
import {chapterPage, extraPage, homePage, lessonPage} from './layout.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));

export function build(out) {
  fs.rmSync(out, {recursive: true, force: true});
  const write = (name, text) => {
    const file = path.join(out, name);
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, text);
  };
  for (const name of fs.readdirSync(path.join(root, 'src'))) write(`app/${name}`, fs.readFileSync(path.join(root, 'src', name)));
  for (const name of ['runtime.json', 'LICENSE']) write(name === 'LICENSE' ? 'LICENSE.txt' : name, fs.readFileSync(path.join(root, name)));
  write('index.html', homePage(COURSE));
  for (const chapter of COURSE.chapters) {
    write(`${chapter.folder}/index.html`, chapterPage(COURSE, chapter));
    for (const unit of [...chapter.lessons, chapter.task, chapter.practice].filter(Boolean)) write(`${chapter.folder}/${unit.folder}/index.html`, lessonPage(COURSE, chapter, unit));
    if (chapter.extra) write(`${chapter.folder}/${chapter.extra.folder}/index.html`, extraPage(COURSE, chapter, chapter.extra));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = path.resolve(process.argv[2] ?? path.join(root, 'out/site'));
  if (fs.existsSync(out) && !fs.existsSync(path.join(out, 'runtime.json'))) throw Error(`${out} is there and was not written by this script.`);
  build(out);
  console.log(out);
}
