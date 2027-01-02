// SPDX-License-Identifier: MIT
// The page "Get your Pico 2 ready": no program to change. The runtime builds the page's own program for the board,
// and the file for the board is made from what it built (board-file.mjs). The lesson counts as done once it is opened: a
// learner without a board goes on with the model, and a board's LED is not something a page can see.
import {available, mountRunner} from './machine.mjs';
import {offerFile} from './board-file.mjs';
import {read, write} from './records.mjs';

const article = document.querySelector('[data-board-ready]'), data = JSON.parse(article.querySelector('[data-ready-data]').textContent);
const button = article.querySelector('[data-board-file]'), words = article.querySelector('[data-board-file-words]');
write(data.key, {...read(data.key), done: true});
const canRun = Boolean(await available());
document.documentElement.classList.toggle('can-run', canRun);
if (canRun) {
  mountRunner('page');
  offerFile(button, words, () => data.program, data.file);
}
