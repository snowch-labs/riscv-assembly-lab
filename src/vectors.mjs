// SPDX-License-Identifier: MIT
// The panel "Vector registers": a row for each vector register that the lesson names, and a column for each
// place. A state of the runtime has `vregs` (32 registers of 16 bytes each), `vl` and `vtype`. They are null
// until the program has used a vector instruction. The places from `vl` on are unused, and show so.

// The size of each number in bytes, from `vtype`, or 0 when `vtype` is not set (its highest bit, vill).
export function size(vtype) {
  if (vtype === null || vtype === undefined) return 0;
  const bits = BigInt(vtype);
  return bits >> 63n ? 0 : 1 << Number((bits >> 3n) & 7n);
}
// The numbers in a register, each of `bytes` bytes, as text.
export function places(register, bytes) {
  const view = new DataView(register.buffer, register.byteOffset, register.length), all = [];
  for (let at = 0; at + bytes <= register.length; at += bytes)
    all.push(String(bytes === 8 ? view.getBigInt64(at, true) : bytes === 4 ? view.getInt32(at, true) : bytes === 2 ? view.getInt16(at, true) : view.getInt8(at)));
  return all;
}
const NUMBER = name => Number(name.slice(1));
const ZERO = new Uint8Array(16);
const same = (a, b) => a.length === b.length && a.every((byte, i) => byte === b[i]);
const and = list => list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;

// What a step changed in the named vector registers, and in `vl`, as words for the line under the buttons.
export function vectorWords(names, state, before) {
  if (!names.length || !state?.vregs) return '';
  const bytes = size(state.vtype), words = [];
  if (state.vl !== (before?.vl ?? null) && bytes) words.push(`Now \`vl\` is ${state.vl}.`);
  for (const name of names) {
    const now = state.vregs[NUMBER(name)], was = before?.vregs?.[NUMBER(name)] ?? ZERO;
    if (!bytes || !state.vl || same(now, was)) continue;
    words.push(`Now \`${name}\` holds ${and(places(now, bytes).slice(0, state.vl))}.`);
  }
  return words.map(text => text + ' ').join('');
}

const node = (name, className, text) => {
  const made = document.createElement(name);
  if (className) made.className = className;
  if (text !== undefined) made.replaceChildren(...String(text).split('`').map((part, i) => i % 2 ? Object.assign(document.createElement('code'), {textContent: part}) : part));
  return made;
};
// Draws the panel into `box` for the state of a run or a step. `before` is the state before a step, for the marks
// of what changed. A state without vector registers, as after a crash, leaves what the panel shows.
export function drawVectors(box, names, state, before) {
  if (!state || !names.length) { box.hidden = true; return; }
  if (!state.vregs && !state.live && !box.hidden && box.childNodes.length) return;
  const bytes = state.vregs ? size(state.vtype) : 0, count = bytes ? state.vregs[0].length / bytes : 0;
  const title = node('h3', '', 'Vector registers'), line = node('p', 'small vector-line');
  title.id = 'vectors-title';
  const parts = [title, line];
  // A run that broke off keeps no vector registers. Step shows them up to the line that broke off.
  if (!state.vregs) line.append(state.live ? 'No vector instruction has run yet.' : state.end?.signal ? 'The program broke off, so the vector registers were not kept. Step shows them up to that line.'
    : state.end?.status !== undefined ? 'No vector instruction ran.' : 'The program was stopped, so the vector registers were not kept.');
  else if (!bytes) line.replaceChildren(...node('span', '', 'The vector registers are not set up. A `vsetvli` sets them up again.').childNodes);
  else line.replaceChildren(...node('span', '', `\`vl\` is ${state.vl}, so ${state.vl === 1 ? '1 place is' : `${state.vl} places are`} in use. Each number has ${bytes} bytes.`).childNodes);
  if (count) {
    const table = node('table'), head = node('tr'), wrap = node('div', 'rounds-box');
    table.setAttribute('aria-labelledby', title.id);
    for (const text of ['Register', ...Array.from({length: count}, (_, i) => String(i))]) { const cell = node('th', '', text); cell.scope = 'col'; head.append(cell); }
    table.append(head);
    for (const name of names) {
      const row = node('tr'), now = places(state.vregs[NUMBER(name)], bytes), was = before?.vregs && size(before.vtype) === bytes ? places(before.vregs[NUMBER(name)], bytes) : null;
      const first = node('th', '', `\`${name}\``);
      first.scope = 'row';
      row.append(first);
      now.forEach((value, i) => {
        if (i >= state.vl) { row.append(node('td', 'is-unused', 'unused')); return; }
        const cell = node('td', '', value);
        if (was && was[i] !== value) { cell.className = 'is-changed'; cell.append(node('span', 'was', `was ${was[i]}`)); }
        row.append(cell);
      });
      table.append(row);
    }
    wrap.append(table);
    parts.push(wrap);
  }
  box.replaceChildren(...parts);
  box.hidden = false;
}
