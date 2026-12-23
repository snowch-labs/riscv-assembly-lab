// SPDX-License-Identifier: MIT
// The learner's own programs in the playground, kept in this browser under their names.
// A program is {id, name, source}. One that came from a lesson has the lesson's id in
// `from`, and a challenge has its id in `challenge`.
export const KEY = 'riscv-assembly:playground';
const EMPTY = {open: null, programs: [], done: []};

export function read() {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY));
    const text = value => typeof value === 'string';
    return {open: kept.open ?? null, done: (kept.done ?? []).filter(text),
      programs: kept.programs.filter(item => text(item?.id) && text(item.name) && text(item.source))};
  } catch { return structuredClone(EMPTY); }
}
// Changes what is kept now, so that another tab's programs stay. False when the browser does not allow it.
export function change(act) {
  const kept = read();
  act(kept);
  try { localStorage.setItem(KEY, JSON.stringify(kept)); return true; } catch { return false; }
}
// The name, with a number after it if another program has it.
export function freeName(name, programs, id) {
  const taken = new Set(programs.filter(item => item.id !== id).map(item => item.name)), plain = name.replace(/ \(\d+\)$/, '');
  if (!taken.has(name)) return name;
  for (let n = 2; ; n++) if (!taken.has(`${plain} (${n})`)) return `${plain} (${n})`;
}
export const fileName = name => (name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'program') + '.s';

// The way from a lesson to the playground. The program goes along in the address, so
// nothing of the lesson's own work is touched, and a new tab works too.
export const address = (link, from, program) => link.getAttribute('href').split('#')[0] + '#' + new URLSearchParams({from, program});
export function arrived(hash) {
  const said = new URLSearchParams(hash.slice(1)), from = said.get('from'), source = said.get('program');
  return from && source !== null ? {from, source} : null;
}
