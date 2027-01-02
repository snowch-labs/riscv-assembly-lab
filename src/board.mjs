// SPDX-License-Identifier: MIT
// The panel "The board", for a program that runs on the model of the Pico 2 (pico.mjs): the LED on pin 25, the
// button on pin 15, which the learner can hold, and the last stores to the board. After a passed check, the card "Try
// it on your Pico 2" makes the file for a real board. A state from the model has `board`: {led, button, steps, changes,
// writes, led25, buttonPin, input, on}. The words are plain: they name only what chapters 23 to 25 show the learner, the
// addresses of its table and MTIME, and never a part of the chip that the given `setup` gets ready.
import {uf2} from './uf2.mjs';

const node = (name, className, text) => {
  const made = document.createElement(name);
  if (className) made.className = className;
  if (text !== undefined) made.replaceChildren(...String(text).split('`').map((part, i) => i % 2 ? Object.assign(document.createElement('code'), {textContent: part}) : part));
  return made;
};
const count = number => number.toLocaleString('en-GB');
const hex = value => '0x' + (value >>> 0).toString(16);
// What a store does, in the words of the table in The chip's parts, by its address. Any other store changes another part of the chip.
const STORES = {0xd0000010: 'writes the output bits', 0xd0000018: 'sets output bits', 0xd0000020: 'clears output bits', 0xd0000028: 'flips output bits',
  0xd00001b0: 'sets MTIME', 0xd00001b4: 'sets the high half of MTIME', 0xd00001b8: 'sets MTIMECMP', 0xd00001bc: 'sets the high half of MTIMECMP', 0x40028234: 'clears a press',
  0x4002824c: 'lets a press interrupt', 0xd0000054: 'sends a number to the other core'};
export const storeDoes = address => STORES[address >>> 0] ?? 'changes another part of the chip';
// A store in a sentence: "It stored 0x2000000 at 0xd0000028, which flips output bits."
export const storeWords = ({address, value}) => `It stored ${hex(value)} at ${hex(address)}, which ${storeDoes(address)}.`;
// A time on the board, from a number of seconds: about 2.5 seconds, about 40 milliseconds.
// A number of a unit, with the singular for 1: about 1 millisecond, about 3 microseconds.
const unit = (n, name) => `about ${n} ${name}${n === 1 ? '' : 's'}`;
export const about = seconds => seconds >= 1 ? unit(+seconds.toFixed(1), 'second') : seconds >= 0.001 ? unit(Math.round(seconds * 1000), 'millisecond') : unit(Math.max(1, Math.round(seconds * 1e6)), 'microsecond');
// The words for MTIME, and for core 1, from a state's `board`. A tick is about a microsecond.
export function timeWords(board) {
  if (!board) return 'MTIME counts about a million ticks a second, once setup has run.';
  if (!board.ticking) return board.mtime ? `MTIME holds ${count(board.mtime)}, but it no longer counts.` : 'MTIME stays 0, because the set-up has not started it.';
  // A tick is `board.tick` cycles of clk_sys, about 48 MHz: 48 with RISCV_CYCLES at 12, a microsecond.
  // No time for 0 ticks, and the singular for 1.
  if (!board.mtime) return 'MTIME: 0 ticks so far.';
  return `MTIME: ${count(board.mtime)} tick${board.mtime === 1 ? '' : 's'}, ${about(board.mtime * (board.tick ?? 48) / 48e6)}.`;
}
export function coreWords(board) {
  const one = board?.core1;
  if (!one || one.rom) return board ? 'Core 1 still waits in the boot ROM.' : 'Core 1 waits in the boot ROM until core 0 starts it.';
  if (one.end?.returned) return 'Core 1 returned into the boot ROM, which stops it.';
  if (one.end) return 'Core 1 stays in a loop that does nothing.';
  return one.asleep ? `Core 1 sleeps in its wfi instruction${one.line ? `, at line ${one.line}${one.file ? ` of ${one.file}` : ''}` : ''}.` : `Core 1 runs${one.line ? `: its next line is line ${one.line}${one.file ? ` of ${one.file}` : ''}` : ''}.`;
}
// Why the LED is dark, in plain words. The given `setup` gets the pin ready: a pin that is not ready means that the set-up
// did not run as given (reset, the function, the pad, the output). Otherwise the LED's output bit is 0: not yet set, or
// cleared again, as `changes` (the LED's changes so far) tells. Where the learner writes the set-up (`own`, chapter
// "Light the LED yourself"), the words name the first step that is missing, in the order of the chapter.
export function whyDark(pin, changes = 0, own = false) {
  if (own) {
    if (pin.reset) return 'IO_BANK0 or PADS_BANK0 is still held in reset';
    if (pin.func !== 5) return `pin 25 has the function ${pin.func}, not 5 for SIO`;
    if (pin.iso) return 'the pad of pin 25 is still cut off by ISO';
    if (pin.od) return 'the pad of pin 25 has its output turned off by OD';
    if (!pin.oe) return 'pin 25 is not an output, because its bit in GPIO_OE is 0';
  } else if (pin.reset || pin.func !== 5 || pin.iso || pin.od || !pin.oe) return 'the set-up has not got it ready yet';
  return changes ? 'the program switched it off' : 'the program hasn\u2019t switched it on yet';
}

// Finds the panel's parts in `box` and keeps them up to date, and the card's button for the file in the page.
// `image()` gives the image of the build that last passed its check, or null before one has. `name` is the name of the file.
export function mountBoard(box, {image, name = 'program'}) {
  const part = id => box.querySelector(`[data-board-${id}]`);
  const ui = {time: part('time'), core1: part('core1'), led: part('led'), words: part('led-words'), button: part('button'), reads: part('reads'), count: part('count'), writes: part('writes'),
    file: document.querySelector('[data-board-file]'), note: document.querySelector('[data-board-file-words]')};
  let held = false, last = null;
  const own = box.hasAttribute('data-board-own');
  if (ui.button) ui.button.addEventListener('click', () => {
    held = !held;
    ui.button.setAttribute('aria-pressed', String(held));
    ui.button.textContent = held ? 'Let go of the button' : 'Hold the button';
    draw(last);
  });
  ui.file?.addEventListener('click', () => {
    const made = image() ? uf2(image()) : {error: 'Choose Run and check once more. The file is made from the program that passed, and this page has not checked one since it opened.'};
    if (made.error) { ui.note.textContent = made.error; return; }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([made.bytes], {type: 'application/octet-stream'}));
    link.download = `${name}.uf2`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    ui.note.textContent = `The file ${name}.uf2 is in your downloads.`;
  });
  // The LED and what pin 15 reads, for a state, or as before the first run.
  function draw(state) {
    last = state;
    const board = state?.board, on = Boolean(board?.led);
    ui.led.classList.toggle('is-on', on);
    ui.words.textContent = !board ? 'The LED is off. Nothing has run yet.' : on ? 'The LED is on.' : `The LED is off: ${whyDark(board.led25, board.changes, own)}.`;
    // A pin that nothing pulls floats: on a board it may read either number. The model reads 0.
    const input = board?.input;
    if (ui.reads) ui.reads.textContent = !board ? 'The button reads 1 while it is free, and 0 while you hold it.' : input.ie && !input.iso && input.float && !board.button
      ? `Nothing pulls the button\u2019s pin up. The model read ${input.reads}, but a board may read 0 or 1.` : `The button read ${input.reads} at the end.`;
    // Other pins that SIO drives to 1, such as an LED that the learner wired to the board.
    const others = Array.from({length: 30}, (_, n) => n).filter(n => n !== 25 && (board?.on ?? 0) >>> n & 1);
    if (board && others.length) ui.words.textContent += ` Pin ${others.join(' and pin ')} ${others.length > 1 ? 'are' : 'is'} on, at 1.`;
    ui.count.hidden = !board;
    // With time that passed while a core slept, or a second core, the count gives the time on the board too.
    const span = board && board.cycles !== board.steps ? `${about(board.cycles / 48e6)} on the board (${count(board.steps)} instructions of core 0)` : `${count(board?.steps ?? 0)} instructions`;
    if (board) ui.count.textContent = board.changes ? `The LED changed ${board.changes === 1 ? 'once' : `${count(board.changes)} times`} in ${span}.` : `The LED did not change in ${span}.`;
    if (ui.time) ui.time.textContent = timeWords(board);
    if (ui.core1) ui.core1.textContent = coreWords(board);
    drawWrites(board?.writes ?? [], Boolean(board && board.cycles !== board.steps));
  }
  // `timed`: time passed while a core slept, or core 1 ran, so the stores go by the cycle of the board, not by the instruction of core 0.
  function drawWrites(writes, timed) {
    ui.writes.hidden = !writes.length;
    if (!writes.length) return;
    const title = node('h4', '', 'The last stores to the board'), table = node('table'), head = node('tr'), wrap = node('div', 'rounds-box');
    title.id = 'board-writes-title';
    table.setAttribute('aria-labelledby', title.id);
    for (const text of [timed ? 'Cycle' : 'Instruction', 'Address', 'Value']) { const cell = node('th', '', text); cell.scope = 'col'; head.append(cell); }
    table.append(head);
    for (const {step, cycle, core, address, value} of writes.slice(-6)) {
      const row = node('tr'), first = node('th', '', count(timed ? cycle + 1 : step)), cell = node('td', 'board-register');
      first.scope = 'row';
      // What the store does stands under its address.
      cell.append(node('code', '', hex(address)), node('span', 'board-part', [storeDoes(address), core ? 'from core 1' : ''].filter(Boolean).join(', ')));
      row.append(first, cell, node('td', '', hex(value)));
      table.append(row);
    }
    wrap.append(table);
    ui.writes.replaceChildren(title, wrap);
  }
  draw(null);
  return {draw, held: () => held, clear: () => draw(null)};
}
