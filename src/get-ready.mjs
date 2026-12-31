// SPDX-License-Identifier: MIT
// The page "Get your Pico 2 ready": no program to change. The runtime builds the page's own program for the board,
// and the file for the board is made from what it built (uf2.mjs). The lesson counts as done once it is opened: a
// learner without a board goes on with the model, and a board's LED is not something a page can see.
import {available, mountRunner, work} from './machine.mjs';
import {program} from './files.mjs';
import {read, write} from './records.mjs';
import {uf2} from './uf2.mjs';

const article = document.querySelector('[data-board-ready]'), data = JSON.parse(article.querySelector('[data-ready-data]').textContent);
const button = article.querySelector('[data-board-file]'), words = article.querySelector('[data-board-file-words]');
write(data.key, {...read(data.key), done: true});
const canRun = Boolean(await available());
document.documentElement.classList.toggle('can-run', canRun);
if (canRun) {
  mountRunner('page');
  let bytes = null;
  button.addEventListener('click', async () => {
    button.disabled = true;
    words.textContent = bytes ? '' : 'Making the file\u2026';
    try {
      // The runtime builds the program once. Its answer is the bytes for the board, or why it could not build them.
      if (!bytes) await work(async ask => {
        const reply = await ask('build', program(data.program, 'pico2'));
        const made = reply.ok && reply.image ? uf2(reply.image) : {error: 'The file could not be made. Load the page again, and try once more.'};
        if (made.error) throw Error(made.error);
        bytes = made.bytes;
        return {built: true};
      }, () => {});
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([bytes], {type: 'application/octet-stream'}));
      link.download = `${data.file}.uf2`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      words.textContent = `The file ${data.file}.uf2 is in your downloads.`;
    } catch (error) { words.textContent = error.message; } finally { button.disabled = false; }
  });
}
