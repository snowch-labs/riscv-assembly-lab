// SPDX-License-Identifier: MIT
// What the Memory table says: which labels are in it, what each row holds, and which
// registers point to it. With RISCV_RELEASE the bytes come from the real runtime.
import test from 'node:test';
import assert from 'node:assert/strict';
import {changes, places, rows} from '../src/memory.mjs';
import {open} from './runtime.mjs';

const bytes = (...numbers) => new Uint8Array(new BigInt64Array(numbers.map(BigInt)).buffer);
const short = all => all.map(({address, name, value, was, here}) => [address, name, value, was, here.map(({name, at}) => at === address ? name : `${name} at ${at}`).join()]);

test('a row for each number, with the registers that point into it', () => {
  const wanted = places([{name: '_start', address: 65768, section: '.text', size: 24}, {name: 'list', address: 100, section: '.data', size: 20}, {name: 'part', address: 120, section: '.data', size: 4}], {part: 'numbers'});
  assert.deepEqual(wanted, [{label: 'list', address: 100, kind: 'numbers', length: 20}]);
  const registers = [['t0', 100n], ['t1', 101n], ['t2', 115n], ['t3', 116n], ['t4', 99n], ['t5', 0xffffffffffffffffn], ['t6', 0n]];
  const held = [new Uint8Array([...bytes(-1, 7), 1, 2, 3, 4])];
  // The four bytes at the end are no whole number.
  assert.deepEqual(short(rows(wanted, held, null, registers)), [[100, 'list', -1n, undefined, 't0,t1 at 101'], [108, '', 7n, undefined, 't2 at 115']]);
  assert.deepEqual(short(rows(wanted, [bytes(-1, 8)], held, [])), [[100, 'list', -1n, undefined, ''], [108, '', 8n, 7n, '']]);
  // A place that is not there has no rows.
  assert.deepEqual(rows(wanted, [undefined], held, registers), []);
});

test('bytes, letters and words, as the lesson says', () => {
  const labels = [{name: 'text', address: 200, section: '.data', size: 5}, {name: 'stock', address: 208, section: '.data', size: 8}, {name: 'light', address: 216, section: '.data', size: 2}, {name: 'long', address: 300, section: '.data', size: 900}, {name: 'left', address: 1200, section: '.data', size: 8}];
  const wanted = places(labels, {text: 'letters', stock: 'words', long: 'hex', left: false});
  assert.deepEqual(wanted.map(({label, kind, length}) => [label, kind, length]), [['text', 'letters', 5], ['stock', 'words', 8], ['light', 'bytes', 2], ['long', 'hex', 32]]);
  const held = [new Uint8Array([72, 32, 10, 200, 0]), new Uint8Array([254, 255, 255, 255, 250, 0, 0, 0]), new Uint8Array([90, 200]), new Uint8Array([8, 255])];
  const all = rows(wanted, held, null, [['t0', 201n], ['t1', 213n]]);
  assert.deepEqual(all.slice(0, 5).map(({name, value, letter}) => [name, value, letter]), [['text', 72, '`H`'], ['', 32, 'space'], ['', 10, 'new line'], ['', 200, ''], ['', 0, '']]);
  assert.deepEqual(short(all.slice(5)), [[208, 'stock', -2, undefined, ''], [212, '', 250, undefined, 't1 at 213'], [216, 'light', 90, undefined, ''], [217, '', 200, undefined, ''], [300, 'long', '0x08', undefined, ''], [301, '', '0xff', undefined, '']]);
  assert.deepEqual(all.filter(({here}) => here.length).map(({address}) => address), [201, 212]);
  assert.ok(all.slice(5).every(row => !('letter' in row)));
});

test('what a line stored, in words', () => {
  const row = (value, letter, name = '') => ({address: 70, name, value, was: 1, ...(letter !== undefined && {letter})});
  assert.equal(changes([{address: 1, value: 2}]), '');
  assert.equal(changes([row(5n, undefined, 'price')]), 'Now memory at `price` holds 5. ');
  assert.equal(changes([row(83, '`S`')]), 'Now memory at 70 holds 83, the letter `S`. ');
  assert.equal(changes([row(33, '`!`')]), 'Now memory at 70 holds 33, the character `!`. ');
  assert.equal(changes([row(32, 'space'), row(0, '')]), 'Now memory at 70 holds 32, the space. Now memory at 70 holds 0. ');
  assert.equal(changes([row(0), row(0), row(0)]), 'Now 3 rows of the Memory table have changed. ');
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

test('a number with a fraction shows enough digits, and its exponent whole', async () => {
  const {digits, fraction, fractionBits} = await import('../src/fractions.mjs');
  assert.deepEqual([0.1, 2.5, 100, -40, 12884901888, 1.25e-10, 1e21].map(number => digits(number, 8)),
    ['0.10000000000000001', '2.5', '100', '-40', '12884901888', '1.2500000000000001e-10', '1e+21']);
  assert.deepEqual([Math.fround(0.1), Math.fround(12884901888), Math.fround(6.98e-10)].map(number => digits(number, 4)), ['0.100000001', '1.28849019e+10', '6.97999991e-10']);
  assert.equal(fraction(0xffffffff40400000n), '3');
  assert.equal(fractionBits(0xffffffff40400000n), '0x40400000');
  assert.equal(fractionBits(0x3fb999999999999an), '0x3fb999999999999a');
});
