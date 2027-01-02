// SPDX-License-Identifier: MIT
// A file for the board, made in the page: the runtime builds a program for the Pico 2, and uf2.mjs makes the file that
// the board takes. 23.1's page offers its own program this way, and a page of the board its finished program ("See
// it first"). The card after a passed check uses the build that passed instead (board.mjs).
import {work} from './machine.mjs';
import {program} from './files.mjs';
import {uf2} from './uf2.mjs';

// The bytes of the file for the program `source`. An error says why there are none.
export async function boardFile(source) {
  let bytes = null;
  await work(async ask => {
    const reply = await ask('build', program(source, 'pico2'));
    const made = reply.ok && reply.image ? uf2(reply.image) : {error: 'The file could not be made. Load the page again, and try once more.'};
    if (made.error) throw Error(made.error);
    bytes = made.bytes;
    return {built: true};
  }, () => {});
  return bytes;
}

// Saves `bytes` as the file `name`.uf2 in the learner's downloads.
export function download(bytes, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([bytes], {type: 'application/octet-stream'}));
  link.download = `${name}.uf2`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// A button that makes the file once, at the first click, and downloads it, with a line that says what happened.
// `source()` gives the program. `wait()` gives words if the page cannot build now, and `busy(on)` is told while the
// runtime builds, for a page whose own buttons must wait.
export function offerFile(button, words, source, name, {wait, busy} = {}) {
  let bytes = null;
  button.addEventListener('click', async () => {
    const later = bytes ? '' : wait?.();
    if (later) { words.textContent = later; return; }
    button.disabled = true;
    words.textContent = bytes ? '' : 'Making the file\u2026';
    try {
      if (!bytes) { busy?.(true); try { bytes = await boardFile(source()); } finally { busy?.(false); } }
      download(bytes, name);
      words.textContent = `The file ${name}.uf2 is in your downloads.`;
    } catch (error) { words.textContent = error.message; } finally { button.disabled = false; }
  });
}
