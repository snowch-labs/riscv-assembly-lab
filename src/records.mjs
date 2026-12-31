// SPDX-License-Identifier: MIT
// Each lesson's work, kept in this browser.
const PREFIX = 'riscv-assembly:lesson:';
export const key = id => PREFIX + id;
export const isRecord = key => key === null || key.startsWith(PREFIX);
export const isWork = key => key.startsWith(PREFIX);
export function read(id) {
  try {
    const record = JSON.parse(localStorage.getItem(PREFIX + id));
    return record && typeof record === 'object' ? record : {};
  } catch { return {}; }
}
export function forget(id) { try { localStorage.removeItem(PREFIX + id); } catch { /* there is nothing to forget */ } }
// Whether this browser keeps anything at all.
export function works() {
  try {
    const name = 'riscv-assembly:trial';
    localStorage.setItem(name, '1');
    localStorage.removeItem(name);
    return true;
  } catch { return false; }
}
// False when the browser does not allow it.
export function write(id, record) {
  try { localStorage.setItem(PREFIX + id, JSON.stringify(record)); return true; } catch { return false; }
}
// Pages that moved to another folder keep their done mark: the key of saved work holds the folder. Only the mark goes
// along, since the program on the new page may differ. It goes once: the old record loses it, so that Start again on
// the new page clears it for good. A test checks that each pair is in `moved` of content/course.mjs.
export const MOVED = {'pico-interrupts/board-timer': 'pico/board-timer', 'pico-interrupts/task': 'pico/pause', 'pico-interrupts/practice': 'pico/practice', 'pico-interrupts/second-core': 'pico/second-core'};
export function carryDone() {
  for (const [from, to] of Object.entries(MOVED)) if (read(from).done === true) {
    if (read(to).done !== true) write(to, {...read(to), done: true});
    const {done, ...rest} = read(from);
    if (Object.keys(rest).length) write(from, rest); else forget(from);
  }
}
