// SPDX-License-Identifier: MIT
// The panel "Machine registers": a row for each register of machine mode that the lesson names. A state of a
// program without Linux has `csrs`, each an unsigned BigInt: mstatus, mie, mip, mtvec, mepc, mcause, mtval,
// mscratch, mtime and mtimecmp. A step that took a trap has `trap`, with `cause` and `interrupt`.

const TOP = 1n << 63n, LARGEST = (1n << 64n) - 1n;
const hex = value => '0x' + value.toString(16);
// What the cause in mcause means, by its low bits. The top bit says whether it was an interrupt.
const CAUSES = {0: 'a jump to an address that is not a multiple of 4', 1: 'a jump to an address with no instructions', 2: 'an instruction that cannot run',
  4: 'a load from an address that is not a multiple of its size', 5: 'a load fault', 6: 'a store to an address that is not a multiple of its size', 7: 'a store fault', 11: 'an `ecall`'};
// 11 is an interrupt from outside the core. On the Pico 2 in chapter 25 that is IO_BANK0's, from a pin.
const INTERRUPTS = {7: 'the timer\u2019s interrupt', 11: 'an interrupt from a pin'};
export const causeOf = (cause, interrupt) => (interrupt ? INTERRUPTS : CAUSES)[cause] ?? (interrupt ? `interrupt ${cause}` : `cause ${cause}`);
const bit = (value, number) => (value >> BigInt(number)) & 1n ? 'on' : 'off';

// The words for one register: the value, and what it means for the program. `where` names the line of an address.
// `board` is true for the Pico 2 (chapter 25): its registers have 32 bits, and mie and mip show bit 11 too.
export function shown(name, value, where = () => '', board = false) {
  const at = where(value);
  switch (name) {
    case 'mstatus': return {value: `bit 3 ${bit(value, 3)}`, means: 'on lets interrupts come'};
    case 'mie': return board ? {value: `bit 7 ${bit(value, 7)}, bit 11 ${bit(value, 11)}`, means: 'on lets the timer, and the pins, interrupt'} : {value: `bit 7 ${bit(value, 7)}`, means: 'on lets the timer interrupt'};
    case 'mip': return board ? {value: `bit 7 ${bit(value, 7)}, bit 11 ${bit(value, 11)}`, means: 'on while the timer\u2019s, or a pin\u2019s, interrupt waits'} : {value: `bit 7 ${bit(value, 7)}`, means: 'on while the timer\u2019s interrupt waits'};
    case 'mtvec': return {value: value ? hex(value) : '0', means: value ? at ? `the handler, at ${at}` : 'the handler' : 'no handler yet'};
    case 'mepc': return {value: value ? hex(value) : '0', means: value ? at ? `go back to ${at}` : 'where to go back to' : 'no trap yet'};
    case 'mcause': {
      if (!value) return {value: '0', means: 'no trap yet'};
      const interrupt = value >= (board ? 1n << 31n : TOP), cause = Number(value & 0xffn);
      return {value: interrupt ? `top bit and ${cause}` : String(cause), means: causeOf(cause, interrupt)};
    }
    case 'mtimecmp': return {value: value === LARGEST ? 'not set' : String(value), means: value === LARGEST ? 'the largest number' : 'the interrupt comes at this time'};
    case 'mtime': return {value: String(value), means: 'ticks since the start'};
    default: return {value: hex(value), means: ''};
  }
}

const node = (name, className, text) => {
  const made = document.createElement(name);
  if (className) made.className = className;
  if (text !== undefined) made.replaceChildren(...String(text).split('`').map((part, i) => i % 2 ? Object.assign(document.createElement('code'), {textContent: part}) : part));
  return made;
};
// Draws the panel into `box` for the state of a run or a step. Each value has what it means under it, so that
// the table fits a phone. `before` is the state before a step, for the
// marks of what changed. `where(address)` gives the words for the line at an address, or ''.
export function drawCsrs(box, names, state, before, where) {
  if (!state || !names.length) { box.hidden = true; return; }
  if (!state.csrs) { if (!box.childNodes.length) box.hidden = true; return; }
  const title = node('h3', '', 'Machine registers'), table = node('table'), wrap = node('div', 'rounds-box'), head = node('tr');
  title.id = 'csrs-title';
  table.setAttribute('aria-labelledby', title.id);
  for (const text of ['Register', 'Value']) { const cell = node('th', '', text); cell.scope = 'col'; head.append(cell); }
  table.append(head);
  for (const name of names) {
    const board = Boolean(state.board), row = node('tr'), first = node('th', '', `\`${name}\``), now = shown(name, state.csrs[name], where, board);
    first.scope = 'row';
    const value = node('td', 'csr-value', now.value);
    const was = before?.csrs && before.csrs[name] !== state.csrs[name] ? shown(name, before.csrs[name], where, board).value : null;
    if (was !== null && was !== now.value) { value.className += ' is-changed'; value.append(node('span', 'was', `was ${was}`)); }
    if (now.means) value.append(node('span', 'csr-means', now.means));
    row.append(first, value);
    table.append(row);
  }
  wrap.append(table);
  box.replaceChildren(title, wrap);
  box.hidden = false;
}

// The words for a step that took a trap, in place of "Line 9 ran.". `line` is the line the trap came at.
export function trapWords(trap, line) {
  if (trap.interrupt) return `${trap.cause === 11 ? 'An interrupt from a pin' : 'The timer\u2019s interrupt'} came before ${line} could run. The processor kept that line\u2019s address in \`mepc\` and went to the handler.`;
  if (trap.cause === 11) return `${line[0].toUpperCase() + line.slice(1)} ran. Its \`ecall\` is a trap: the processor kept the line\u2019s address in \`mepc\` and went to the handler.`;
  return `${line[0].toUpperCase() + line.slice(1)} could not run: ${causeOf(trap.cause, false)}. The processor kept its address in \`mepc\` and went to the handler.`;
}
