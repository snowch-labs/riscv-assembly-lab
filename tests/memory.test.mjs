// SPDX-License-Identifier: MIT
// What the Memory table says: which labels are in it, what each row holds, and which
// registers point to it. With RISCV_RELEASE the bytes come from the real runtime.
import test from 'node:test';
import assert from 'node:assert/strict';
import {inside, places, rows} from '../src/memory.mjs';
import {open} from './runtime.mjs';

const bytes = (...numbers) => new Uint8Array(new BigInt64Array(numbers.map(BigInt)).buffer);
const short = all => all.map(({address, name, value, was, here}) => [address, name, value, was, here.map(({name, into}) => `${name} ${inside(into)}`.trim()).join()]);

test('a row for each number, with the registers that point into it', () => {
  const wanted = places([{name: '_start', address: 65768, section: '.text', size: 24}, {name: 'list', address: 100, section: '.data', size: 20}, {name: 'letter', address: 120, section: '.data', size: 1}]);
  assert.deepEqual(wanted, [{label: 'list', address: 100, length: 20}]);
  const registers = [['t0', 100n], ['t1', 101n], ['t2', 115n], ['t3', 116n], ['t4', 99n], ['t5', 0xffffffffffffffffn], ['t6', 0n]];
  const held = [new Uint8Array([...bytes(-1, 7), 1, 2, 3, 4])];
  // The four bytes at the end are no whole number.
  assert.deepEqual(short(rows(wanted, held, null, registers)), [[100, 'list', -1n, undefined, 't0,t1 1 byte in'], [108, '', 7n, undefined, 't2 7 bytes in']]);
  assert.deepEqual(short(rows(wanted, [bytes(-1, 8)], held, [])), [[100, 'list', -1n, undefined, ''], [108, '', 8n, 7n, '']]);
  // A place that is not there has no rows.
  assert.deepEqual(rows(wanted, [undefined], held, registers), []);
});

test('the memory of a program, on the real runtime', {skip: process.env.RISCV_RELEASE ? false : 'RISCV_RELEASE is not set, so no program ran'}, async () => {
  const engine = await open(process.env.RISCV_RELEASE);
  const built = await engine.build({source: '.data\nlist: .dword 3, -4\n.text\n.globl _start\n_start:\n la t0, list\n ld t1, 8(t0)\n sd t1, 0(t0)\n li a0, 0\n li a7, 93\n ecall\n'});
  assert.ok(built.ok, built.out);
  const wanted = places(built.labels), seen = [];
  let before = null;
  for (let state = await engine.step({restart: true}); state.live; state = await engine.step({})) {
    const held = [];
    for (const {address, length} of wanted) held.push((await engine.read({address, length})).bytes);
    seen.push(rows(wanted, held, before, [['t0', state.regs[5]]]).map(({value, was, here}) => `${value}${was === undefined ? '' : ` was ${was}`}${here.length ? ' <' : ''}`).join(' | '));
    before = held;
  }
  assert.deepEqual(seen, ['3 | -4', '3 < | -4', '3 < | -4', '-4 was 3 < | -4', '-4 < | -4', '-4 < | -4']);
  const {memory} = await engine.run({memory: wanted.map(({label, length}) => ({label, length}))});
  assert.deepEqual(short(rows(wanted, memory.map(item => item.bytes), null, [])).map(row => row[2]), [-4n, -4n]);
});
