// SPDX-License-Identifier: MIT
// The panel "The board", for a program that runs on the model of the Pico 2 (pico.mjs): the LED on pin 25, the
// button on pin 15, which the learner can hold, the last stores to the board's registers, and the file for a real
// board. A state from the model has `board`: {led, button, steps, changes, writes, led25, buttonPin, input, on}.
import {uf2} from './uf2.mjs';

const node = (name, className, text) => {
  const made = document.createElement(name);
  if (className) made.className = className;
  if (text !== undefined) made.replaceChildren(...String(text).split('`').map((part, i) => i % 2 ? Object.assign(document.createElement('code'), {textContent: part}) : part));
  return made;
};
const count = number => number.toLocaleString('en-GB');
// What a store does at a copy of the registers of RESETS, IO_BANK0 or PADS_BANK0.
const ALIAS = {CLR: 'clears bits', SET: 'sets bits', XOR: 'flips bits'};
const hex = value => '0x' + (value >>> 0).toString(16);
// A time on the board, from a number of seconds: about 2.5 seconds, about 40 milliseconds.
// A number of a unit, with the singular for 1: about 1 millisecond, about 3 microseconds.
const unit = (n, name) => `about ${n} ${name}${n === 1 ? '' : 's'}`;
export const about = seconds => seconds >= 1 ? unit(+seconds.toFixed(1), 'second') : seconds >= 0.001 ? unit(Math.round(seconds * 1000), 'millisecond') : unit(Math.max(1, Math.round(seconds * 1e6)), 'microsecond');
// The words for MTIME, and for core 1, from a state's `board` (chapter 24). A tick is about a microsecond.
export function timeWords(board) {
  if (!board) return 'MTIME counts the ticks of the RISC-V cores, once a program starts the tick.';
  if (!board.ticking) return board.mtime ? `MTIME holds ${count(board.mtime)}, but it no longer counts.` : 'The tick is not started, so MTIME stays 0.';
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
// Why pin 25 does not light the LED, from what the program wrote. The first missing piece, in the order of the set-up.
export function whyDark(pin) {
  if (pin.reset) return 'IO_BANK0 or PADS_BANK0 is held in reset';
  if (pin.func !== 5) return 'pin 25\u2019s function is not SIO (5)';
  if (pin.iso) return 'pin 25\u2019s pad is still cut off (ISO)';
  if (pin.od) return 'pin 25\u2019s pad has its output turned off (OD)';
  if (!pin.oe) return 'pin 25 is not an output';
  if (!pin.out) return 'pin 25\u2019s output is 0';
  return '';
}

// Finds the panel's parts in `box` and keeps them up to date. `image()` gives the image of the last build, or null
// when the program in the editor has changed since. `name` is the name of the file.
export function mountBoard(box, {image, name = 'program', pin: pinOf = () => 15}) {
  const part = id => box.querySelector(`[data-board-${id}]`);
  const ui = {time: part('time'), core1: part('core1'), led: part('led'), words: part('led-words'), button: part('button'), reads: part('reads'), count: part('count'), writes: part('writes'), file: part('file'), note: part('file-words')};
  let held = false, last = null;
  if (ui.button) ui.button.addEventListener('click', () => {
    held = !held;
    ui.button.setAttribute('aria-pressed', String(held));
    ui.button.textContent = held ? 'Let go of the button' : 'Hold the button';
    draw(last);
  });
  ui.file?.addEventListener('click', () => {
    const made = image() ? uf2(image()) : {error: 'Choose Run first. The file is made from the program that ran last, and this one has changed since.'};
    if (made.error) { ui.note.textContent = made.error; return; }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([made.bytes], {type: 'application/octet-stream'}));
    link.download = `${name}.uf2`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    ui.note.textContent = `The file ${name}.uf2 is in your downloads. Hold the board\u2019s BOOTSEL button while you plug it in, and copy the file to the drive RP2350 that appears. The file follows the format of the Pico SDK, Raspberry Pi\u2019s own kit for programs on the board. The course has not tried it on a board yet.`;
  });
  // The LED and what pin 15 reads, for a state, or as before the first run.
  function draw(state) {
    last = state;
    const board = state?.board, on = Boolean(board?.led);
    ui.led.classList.toggle('is-on', on);
    const why = board && !on ? whyDark(board.led25) : '';
    ui.words.textContent = !board ? 'The LED on pin 25 is off. Nothing has run yet.' : on ? 'The LED on pin 25 is on.' : `The LED on pin 25 is off: ${why || 'nothing has switched it on'}.`;
    // A pin that nothing pulls floats: on a board it may read either number. The model reads 0.
    const input = board?.input, pin = board?.buttonPin ?? pinOf();
    if (ui.reads) ui.reads.textContent = !board ? `The button joins pin ${pin} to ground while you hold it.` : input.ie && !input.iso && input.float && !board.button
      ? `Pin ${pin} floats: nothing pulls it up or down. The model read ${input.reads}, but a board may read 0 or 1.` : `Pin ${pin} read ${input.reads} at the end.`;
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
    const title = node('h4', '', 'The last stores to the board\u2019s registers'), table = node('table'), head = node('tr'), wrap = node('div', 'rounds-box');
    title.id = 'board-writes-title';
    table.setAttribute('aria-labelledby', title.id);
    for (const text of [timed ? 'Cycle' : 'Instruction', 'Register', 'Value']) { const cell = node('th', '', text); cell.scope = 'col'; head.append(cell); }
    table.append(head);
    for (const {step, cycle, core, name, value} of writes.slice(-6)) {
      const row = node('tr'), first = node('th', '', count(timed ? cycle + 1 : step)), cell = node('td', 'board-register'), [, part, own, alias] = /^(\S+) (\S+)(?: \((\w+)\))?$/.exec(name) ?? [, '', name];
      first.scope = 'row';
      // The name of the register breaks after an underscore, and the part of the chip and what the store does stand under it.
      const words = node('code');
      own.split(/(?<=_)/).forEach((piece, i) => { if (i) words.append(document.createElement('wbr')); words.append(piece); });
      cell.append(words, node('span', 'board-part', [part, ALIAS[alias], core ? 'from core 1' : ''].filter(Boolean).join(', ')));
      row.append(first, cell, node('td', '', hex(value)));
      table.append(row);
    }
    wrap.append(table);
    ui.writes.replaceChildren(title, wrap);
  }
  draw(null);
  return {draw, held: () => held, clear: () => draw(null)};
}
