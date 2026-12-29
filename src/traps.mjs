// SPDX-License-Identifier: MIT
// The panel "Traps": what the processor gave to Linux. A step of the runtime lists its traps, each
// {cause, interrupt, value}, with `cause` as in the register scause and `value` as in stval. A run
// lists none, but a crash names the cause and value of the trap that ended the program.

// The words for each cause. `value` says what the value is, or nothing where the processor leaves
// an old value there, as for `ecall`.
const CAUSES = {
  0: {what: 'A jump to an address that is not a multiple of 2', value: 'address'},
  1: {what: 'An instruction at an address with no memory', value: 'address'},
  2: {what: 'An instruction that the processor refused', value: 'instruction'},
  3: {what: 'An `ebreak`'},
  4: {what: 'A load at an address that does not fit its size', value: 'address'},
  5: {what: 'A load from an address with no memory', value: 'address'},
  6: {what: 'A store at an address that does not fit its size', value: 'address'},
  7: {what: 'A store at an address with no memory', value: 'address'},
  8: {what: 'A system call, `ecall`'},
  12: {what: 'A page fault on fetching an instruction', value: 'address'},
  13: {what: 'A page fault on a load', value: 'address'},
  15: {what: 'A page fault on a store', value: 'address'},
};
const INTERRUPTS = {1: 'An interrupt from another processor', 5: 'An interrupt from the timer', 9: 'An interrupt from a device'};
// The signals with which Linux ends a program after a trap.
export const SIGNALS = {4: 'illegal instruction', 5: 'trap', 7: 'bus error', 8: 'arithmetic error', 11: 'segmentation fault'};

const hex = value => '0x' + BigInt(value).toString(16);
// What the processor reports: the cause in words, with the value where it means something.
export function trapWords({cause, interrupt, value}) {
  if (interrupt) return INTERRUPTS[cause] ?? 'An interrupt';
  const known = CAUSES[cause];
  if (!known) return 'A trap';
  return known.value === 'address' ? `${known.what}, at ${hex(value)}` : known.value === 'instruction' ? `${known.what}. Its 32 bits are ${hex(value)}` : known.what;
}
// What Linux did about it. `last` is true for the last trap of a step, and `end` is how the step left the program.
export function linuxWords({cause, interrupt}, last, end, exit) {
  if (last && end?.signal) return `Linux ended the program with signal ${end.signal}${SIGNALS[end.signal] ? `, ${SIGNALS[end.signal]}` : ''}.`;
  if (interrupt) return 'Linux did its own work, and then the program went on.';
  if (cause === 8) return last && exit ? 'Linux ended the program, as the program asked.' : 'Linux did the service or refused it, and put its answer in `a0`. Then it went back to the next instruction.';
  if (cause === 12 || cause === 13 || cause === 15) return 'Linux gave the page, and the processor tried the same instruction again.';
  return 'Linux went back to the program.';
}

const node = (name, className, text) => {
  const made = document.createElement(name);
  if (className) made.className = className;
  if (text !== undefined) made.replaceChildren(...String(text).split('`').map((part, i) => i % 2 ? Object.assign(document.createElement('code'), {textContent: part}) : part));
  return made;
};
// The rows that a panel shows at most. A step that does many instructions can have more.
const MOST = 6;
// Draws the panel into `box`. `traps` is the list of a step, or null after a run. `state` is the state
// after the step or the run: a run shows only the trap that ended the program. The words for an `ecall` say when the
// program asked to end.
export function drawTraps(box, traps, state) {
  if (!box) return;
  if (!state) { box.hidden = true; return; }
  const title = node('h3', '', 'Traps'), line = node('p', 'small trap-line'), parts = [title, line];
  title.id = 'traps-title';
  const exit = Boolean(state.exited ?? state.end?.status !== undefined);
  let list = traps ?? [];
  if (!traps) {
    list = state.crash?.cause !== undefined ? [{cause: state.crash.cause, interrupt: false, value: state.crash.value}] : [];
    line.textContent = list.length ? 'Run shows only the trap that ended the program. Step shows each trap.' : 'Run shows no traps. Step shows each one.';
  } else line.textContent = !list.length ? 'The processor did not go to Linux.' : list.length === 1 ? 'The processor went to Linux once.' : `The processor went to Linux ${list.length} times.`;
  if (list.length) {
    const table = node('table'), head = node('tr'), wrap = node('div', 'rounds-box'), from = Math.max(0, list.length - MOST);
    table.setAttribute('aria-labelledby', title.id);
    for (const text of ['Cause', 'What the processor reports', 'What Linux did']) { const cell = node('th', '', text); cell.scope = 'col'; head.append(cell); }
    table.append(head);
    if (from) { const row = node('tr'), cell = node('td', 'trap-more', `${from} earlier ${from === 1 ? 'trap is' : 'traps are'} left out.`); cell.colSpan = 3; row.append(cell); table.append(row); }
    list.slice(from).forEach((trap, i, shown) => {
      const row = node('tr'), last = i === shown.length - 1, first = node('th', 'trap-cause', String(trap.cause));
      first.scope = 'row';
      row.append(first, node('td', '', trapWords(trap)), node('td', '', linuxWords(trap, last && !state.live, state.end, exit)));
      table.append(row);
    });
    wrap.append(table);
    parts.push(wrap);
  }
  box.replaceChildren(...parts);
  box.hidden = false;
}
