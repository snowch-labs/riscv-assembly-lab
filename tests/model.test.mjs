// SPDX-License-Identifier: MIT
// The model processor of the part "How a processor gets fast", without a runtime. Every number that
// plans/how-a-processor-gets-fast.md gives for Chapter 11 is here.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cycles, decode, endingLine} from '../src/model.mjs';
import {ENDING} from '../content/system.mjs';

// Instructions as numbers, as the assembler makes them. Registers by number: t0 = 5, t1 = 6, t2 = 7.
const addi = (rd, rs1, imm) => (imm & 0xfff) << 20 | rs1 << 15 | rd << 7 | 0x13;
const add = (rd, rs1, rs2) => rs2 << 20 | rs1 << 15 | rd << 7 | 0x33;
const ld = (rd, rs1, imm) => (imm & 0xfff) << 20 | rs1 << 15 | 3 << 12 | rd << 7 | 0x03;
const bnez = rs1 => rs1 << 15 | 1 << 12 | 0x63;
const jal0 = 0x6f;

// The instructions that ran, from a list of numbers at addresses 4 apart, with `next` for a jump.
function ran(words, starts = 0x10000) {
  return words.map((word, i) => ({address: starts + 4 * i, word, regs: null}));
}
// A loop: `body` runs `rounds` times, and its last instruction jumps back while it is not the last round.
function loop(body, rounds, starts = 0x10000) {
  const all = [];
  for (let round = 0; round < rounds; round++) body.forEach((word, i) => all.push({address: starts + 4 * i, word, regs: null}));
  return all;
}

test('what an instruction reads and writes', () => {
  assert.deepEqual(decode(add(7, 5, 6)), {kind: 'r', size: 4, reads: [5, 6], writes: 7, load: false, jumps: false});
  assert.deepEqual(decode(ld(5, 7, 0)), {kind: 'load', size: 4, reads: [7], writes: 5, load: true, jumps: false});
  assert.equal(decode(bnez(5)).jumps, true);
  assert.equal(decode(bnez(5)).writes, 0);
  // x0 is never read, so nothing waits for it.
  assert.deepEqual(decode(addi(5, 0, 7)).reads, []);
});

test('the last lines are found and not counted', () => {
  assert.equal(endingLine(`.text\n_start:\n    addi t0, t0, 1\n\n${ENDING}`), 6);
  assert.equal(endingLine('.text\n_start:\n    addi t0, t0, 1\n'), 0);
});

test('one instruction takes 5 cycles, and five independent ones take 9', () => {
  assert.equal(cycles(ran([addi(5, 0, 1)])).cycles, 5);
  assert.equal(cycles(ran([1, 2, 3, 4, 5].map(n => addi(5 + n % 3, 0, n)))).cycles, 9);
  assert.equal(cycles(ran(Array.from({length: 7}, (_, n) => addi(5, 0, n)))).cycles, 11);
});

test('a result passed on does not wait', () => {
  const model = cycles(ran([addi(5, 0, 7), add(6, 5, 5)]));
  assert.equal(model.waits, 0);
  assert.equal(model.cycles, 6);
});

test('an instruction that uses a loaded value straight after the load waits 1 cycle', () => {
  const model = cycles(ran([ld(5, 7, 0), add(6, 5, 7)]));
  assert.equal(model.waits, 1);
  assert.equal(model.cycles, 7);
  // It stays two cycles in D, and the stage is marked as waiting.
  assert.deepEqual(model.rows[1].cells.map(([, stage, wait]) => stage + (wait ? '-' : '')), ['F', 'D', 'D-', 'E', 'M', 'W']);
  // One line later, nothing waits.
  assert.equal(cycles(ran([ld(5, 7, 0), addi(28, 0, 1), add(6, 5, 7)])).waits, 0);
});

test('two loads and two sums: moving one line saves both waits', () => {
  const waiting = cycles(ran([ld(5, 7, 0), add(28, 28, 5), ld(6, 7, 8), add(28, 28, 6)]));
  const moved = cycles(ran([ld(5, 7, 0), ld(6, 7, 8), add(28, 28, 5), add(28, 28, 6)]));
  assert.deepEqual([waiting.waits, waiting.cycles], [2, 10]);
  assert.deepEqual([moved.waits, moved.cycles], [0, 8]);
});

test('a jump throws away two instructions and costs 2 cycles', () => {
  // A loop of 3 instructions, 4 rounds. The branch jumps back 3 times.
  const model = cycles(loop([addi(6, 6, 2), addi(5, 5, -1), bnez(5)], 4));
  assert.deepEqual([model.instructions, model.jumps, model.lost, model.cycles], [12, 3, 6, 22]);
  assert.equal(model.rows.filter(row => row.thrown).length, 6);
  // A j is decided in E too.
  assert.equal(cycles([{address: 0, word: jal0}, {address: 12, word: addi(5, 0, 1)}]).lost, 2);
});

test('the fix of lesson 4: twice per round in 4 rounds loses 6 cycles, not 14', () => {
  assert.equal(cycles(loop([add(6, 6, 7), addi(5, 5, -1), bnez(5)], 8)).lost, 14);
  assert.equal(cycles(loop([add(6, 6, 7), add(6, 6, 7), addi(5, 5, -1), bnez(5)], 4)).lost, 6);
});
