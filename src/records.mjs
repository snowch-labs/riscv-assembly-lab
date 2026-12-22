// SPDX-License-Identifier: MIT
// Each lesson's work, kept in this browser.
const PREFIX = 'riscv-assembly:lesson:';
export const key = id => PREFIX + id;
export const isRecord = key => key === null || key.startsWith(PREFIX);
export function read(id) {
  try {
    const record = JSON.parse(localStorage.getItem(PREFIX + id));
    return record && typeof record === 'object' ? record : {};
  } catch { return {}; }
}
export function forget(id) { try { localStorage.removeItem(PREFIX + id); } catch { /* there is nothing to forget */ } }
// False when the browser does not allow it.
export function write(id, record) {
  try { localStorage.setItem(PREFIX + id, JSON.stringify(record)); return true; } catch { return false; }
}
