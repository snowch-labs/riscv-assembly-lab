// SPDX-License-Identifier: MIT
// The panel "Page table": how the processor turns an address of the program into a real one. For each
// name that the lesson gives (`pages: ['count']`, a label or a register that holds an address) the
// runtime's `translate` walks the paused program's real Sv39 tables, and the panel shows each table
// that it read: the level, the index, the entry and the names of the entry's bits that are 1.
// Linux keeps the tables only while the program lives, so after its end the panel says so.

const hex = value => value === null || value === undefined ? '' : `0x${BigInt(value).toString(16)}`;
const node = (name, className, text) => {
  const made = document.createElement(name);
  if (className) made.className = className;
  if (text !== undefined) made.replaceChildren(...String(text).split('`').map((part, i) => i % 2 ? Object.assign(document.createElement('code'), {textContent: part}) : part));
  return made;
};

// What the name is: `count`, or the register `t0`.
const called = (name, register) => register ? `the address in \`${name}\`` : `\`${name}\``;
// One sentence on where the walk ended, for the line above the table.
export function pagesLine({name, register, found}) {
  const {address, physical, fault, walk = [], pageSize} = found;
  const at = hex(address), last = walk.at(-1);
  const start = register ? `The register \`${name}\` holds the address ${at}.` : `The label \`${name}\` is at ${at} in the program.`;
  if (fault === 'address') return `${start} It is outside the 39 bits that the table can turn into a real address.`;
  if (fault === 'missing') return `${start} The entry at level ${last?.level ?? 2} is not valid, so it has no real address now.`;
  if (fault === 'reserved') return `${start} The processor refuses the entry at level ${last?.level}, so it has no real address.`;
  if (physical === null || physical === undefined) return start;
  const size = pageSize && pageSize > 4096 ? ` The entry at level ${last.level} ends the walk early, with a page of ${pageSize / 1048576} MB.` : '';
  return `${start} Its real address is ${hex(physical)}.${size}`;
}
// The rows of the table, as text: level, index, entry and bits. A missing entry has the word "not valid".
export function pagesRows(walk) {
  return (walk ?? []).map(({level, index, entry, flags}) => [String(level), String(index), hex(entry), flags.length ? flags.join(' ') : 'not valid']);
}
// Why the panel shows no table: the program is not paused between two of its instructions.
export function pagesGone(state) {
  if (state?.stopped) return 'You stopped the program, so the page read no table. Step shows the table on the way.';
  if (state?.end?.signal) return 'The program broke off, and Linux threw its page table away. Step shows the table up to that line.';
  if (state?.end?.status !== undefined) return 'The program has ended, and Linux threw its page table away. Step shows the table on the way.';
  if (state?.live) return 'The program went past its last line, so the page reads no table here. Step shows the table on the way.';
  return 'The program was stopped, so the page read no table. Step shows the table on the way.';
}

// Draws the panel into `box`. `found` is a list of {name, register, found}, each with the reply of
// `translate`, or null when the program is not paused. `before` is the list of the step before, so that
// the entries that changed are marked, with what they were. `ended` says that the last lines have ended
// the program since the table was read.
export function drawPages(box, found, state, before, ended = false) {
  if (found && !found.length) { box.hidden = true; return; }
  if (!found) {
    if (!state) { box.hidden = true; return; }
    const title = node('h3', '', 'Page table'), line = node('p', 'small pages-line', pagesGone(state));
    box.replaceChildren(title, line);
    box.hidden = false;
    return;
  }
  const title = node('h3', '', 'Page table');
  title.id = 'pages-title';
  const parts = [title];
  for (const [i, item] of found.entries()) {
    parts.push(node('p', 'small pages-line', pagesLine(item)));
    const rows = pagesRows(item.found.walk);
    if (!rows.length) continue;
    const was = before?.find(({name}) => name === item.name)?.found;
    const table = node('table'), head = node('tr'), wrap = node('div', 'rounds-box');
    table.setAttribute('aria-label', `Page table for ${item.name}`);
    for (const text of ['Level', 'Index', 'Entry', 'Bits']) { const cell = node('th', '', text); cell.scope = 'col'; head.append(cell); }
    table.append(head);
    rows.forEach((cells, at) => {
      const row = node('tr'), old = was && was.address === item.found.address ? was.walk?.[at] : null;
      const changed = old && old.entry !== item.found.walk[at].entry;
      cells.forEach((text, column) => {
        const cell = node(column ? 'td' : 'th', column === 3 ? 'pages-bits' : '', text);
        if (!column) cell.scope = 'row';
        if (changed && column >= 2) {
          cell.classList.add('is-changed');
          cell.append(node('span', 'was', `was ${column === 2 ? hex(old.entry) : old.flags.length ? old.flags.join(' ') : 'not valid'}`));
        }
        row.append(cell);
      });
      table.append(row);
    });
    wrap.append(table);
    parts.push(wrap);
    if (i === found.length - 1 && found.some(({found: {physical}}) => physical !== null && physical !== undefined))
      parts.push(node('p', 'small pages-note', 'The real addresses can differ from run to run, because Linux takes whichever real pages are free.'));
  }
  if (ended) parts.push(node('p', 'small pages-note', 'This is the table from before the last lines ended the program.'));
  box.replaceChildren(...parts);
  box.hidden = false;
}
