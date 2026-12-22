// SPDX-License-Identifier: MIT
// Offers the learner's own version of a lesson's program as a file.
import {read} from './records.mjs';
const program = document.querySelector('[data-program]'), button = document.querySelector('[data-download]');
const saved = read(program.dataset.from).example;
if (typeof saved === 'string' && saved.trim()) program.firstElementChild.textContent = saved;
button.hidden = false;
button.addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([program.textContent.replace(/\n*$/, '\n')], {type: 'text/plain'}));
  link.download = program.dataset.file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
