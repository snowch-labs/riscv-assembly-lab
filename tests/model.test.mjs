// SPDX-License-Identifier: MIT
// The model processor of the part "How a processor gets fast", without a runtime. Every number that
// plans/how-a-processor-gets-fast.md gives for Chapter 11 is here.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cycles, decode, endingLine, target} from '../src/model.mjs';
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

// What the grid shows must be possible: one instruction in each stage in each cycle.
function oneInEachStage(model) {
  const seen = new Set();
  for (const row of model.rows) for (const [cycle, stage] of row.cells) {
    assert.ok(!seen.has(`${cycle}${stage}`), `two instructions in ${stage} in cycle ${cycle}`);
    seen.add(`${cycle}${stage}`);
  }
}
const summed = ({instructions, waits, lost, cycles: all}) => assert.equal(all, instructions + 4 + waits + lost);

test('after a load wait, no two instructions are in the same stage, and the cycles add up', () => {
  // The loop of the chapter task: ld, add that needs it, addi, addi, bne, four rounds.
  const round = [ld(28, 5, 0), add(7, 7, 28), addi(5, 5, 8), addi(6, 6, -1), bnez(6)];
  for (const model of [cycles(loop(round, 4)), cycles(ran([ld(5, 7, 0), add(6, 5, 7), addi(28, 0, 1), addi(29, 0, 1)])),
    cycles(ran([ld(5, 7, 0), add(6, 5, 7), add(28, 6, 6), add(29, 6, 6)]))]) { oneInEachStage(model); summed(model); }
  const model = cycles(loop(round, 4));
  assert.deepEqual([model.waits, model.cycles], [4, 34]);
  // Two dashed boxes for each wait: the instruction that waits in decode, and the next one, held in fetch.
  assert.equal(model.rows.flatMap(row => row.cells).filter(([, , waits]) => waits).length, 4 + 4);
});

test('a jump that waits for a load still throws two away, with no stage used twice', () => {
  const jalr = rs1 => rs1 << 15 | 0x67;
  const model = cycles([{address: 0, word: ld(5, 7, 0)}, {address: 4, word: jalr(5)}, {address: 100, word: addi(6, 0, 1)}]);
  oneInEachStage(model); summed(model);
  assert.deepEqual([model.waits, model.lost], [1, 2]);
});

test('a last instruction that jumps to the last lines still counts', () => {
  // A loop with its test at the top: beq to the end, the body, and a j back.
  const beq = rs1 => rs1 << 15 | 0x63 | 12 << 7;
  const body = [beq(5), addi(5, 5, -1), jal0];
  const all = [...loop(body, 2), {address: 0x10000, word: beq(5)}];
  const model = cycles(all, 0x10000 + 12);
  assert.equal(model.jumps, 3);
  summed(model); oneInEachStage(model);
  assert.equal(cycles(all).jumps, 2);
});

// Chapter 12: guessing. A branch with its distance, as the assembler makes it: bne rs1, x0, offset.
const bne = (rs1, offset) => (offset >>> 12 & 1) << 31 | (offset >>> 5 & 0x3f) << 25 | rs1 << 15 | 1 << 12 | (offset >>> 1 & 0xf) << 8 | (offset >>> 11 & 1) << 7 | 0x63;
const beq = (rs1, offset) => bne(rs1, offset) & ~(1 << 12);
const jal = offset => (offset >>> 20 & 1) << 31 | (offset >>> 1 & 0x3ff) << 21 | (offset >>> 11 & 1) << 20 | (offset >>> 12 & 0xff) << 12 | 0x6f;
// The instructions that ran for a loop of `rounds`, made of `body` and a last `bne` back to its start.
// `after` is the address after the loop, where the last round goes on: the model needs it to decide the last branch.
function rounds(body, count, starts = 0x10000) {
  const words = [...body, bne(5, -4 * body.length)], all = [];
  for (let round = 0; round < count; round++) words.forEach((word, i) => all.push({address: starts + 4 * i, word, regs: null}));
  return Object.assign(all, {after: starts + 4 * words.length});
}

test('where a branch or jal goes, from its number', () => {
  assert.equal(target(bne(5, -8), 0x10010), 0x10008);
  assert.equal(target(beq(5, 12), 0x10000), 0x1000c);
  assert.equal(target(jal(-16), 0x10020), 0x10010);
  assert.equal(target(add(5, 6, 7), 0x10000), undefined);
});

test('guessing "does not jump": a loop of 10 rounds is guessed wrong 9 times', () => {
  const loop = rounds([addi(6, 6, 3), addi(5, 5, -1)], 10), model = cycles(loop, loop.after);
  assert.deepEqual([model.guesses, model.wrong, model.lost], [10, 9, 18]);
  assert.deepEqual(model.branches.map(({times}) => times.filter(time => time.wrong).length), [9]);
  // The same as Chapter 11 counted: the rule of Chapter 11 is the default.
  assert.deepEqual(cycles(loop, loop.after, {guess: 'not'}).cycles, model.cycles);
});

test('remembering each branch: the same loop is guessed wrong once, when it ends', () => {
  const loop = rounds([addi(6, 6, 3), addi(5, 5, -1)], 10), model = cycles(loop, loop.after, {guess: 'counter'});
  assert.deepEqual([model.guesses, model.wrong], [10, 1]);
  // A right guess that the branch jumps costs nothing: 30 instructions, 4 more to fill the stages, 2 for the end.
  assert.equal(model.cycles, 30 + 4 + 2);
  // A branch that goes forward is guessed not to jump the first time.
  const forward = cycles([{address: 0x10000, word: beq(5, 8), regs: null}, {address: 0x10008, word: addi(6, 0, 1), regs: null}], undefined, {guess: 'counter'});
  assert.deepEqual([forward.wrong, forward.rows.filter(row => row.thrown).map(row => row.address)], [1, [0x10004, 0x10008]]);
});

test('a loop inside a loop: the counter is wrong only where the inner loop ends', () => {
  // Inner: 4 rounds of an addi and a bne back. Outer: 3 rounds of that, then an addi and a bne back to the inner start.
  const all = [];
  for (let outer = 0; outer < 3; outer++) {
    for (let inner = 0; inner < 4; inner++) all.push({address: 0x10000, word: addi(6, 6, 1), regs: null}, {address: 0x10004, word: bne(6, -4), regs: null});
    all.push({address: 0x10008, word: addi(7, 7, -1), regs: null}, {address: 0x1000c, word: bne(7, -12), regs: null});
  }
  const inner = cycles(all, undefined, {guess: 'counter'}).branches.find(({address}) => address === 0x10004);
  assert.equal(inner.times.length, 12);
  assert.deepEqual(inner.times.filter(time => time.wrong).length, 3);
  // Guessing "does not jump", the inner branch is wrong 9 times.
  assert.equal(cycles(all).branches.find(({address}) => address === 0x10004).times.filter(time => time.wrong).length, 9);
});

test('a branch that goes the other way each time fools the counter', () => {
  // beq forward over one line, taken in every other round, inside a loop of 8 rounds.
  const all = [];
  for (let round = 0; round < 8; round++) {
    const skip = round % 2 === 0;
    all.push({address: 0x10000, word: beq(28, 8), regs: null});
    if (!skip) all.push({address: 0x10004, word: addi(6, 6, 1), regs: null});
    all.push({address: 0x10008, word: addi(5, 5, -1), regs: null}, {address: 0x1000c, word: bne(5, -12), regs: null});
  }
  const model = cycles(all, undefined, {guess: 'counter'}), inside = model.branches.find(({address}) => address === 0x10000);
  assert.equal(inside.times.filter(time => time.wrong).length, 8);
});

test('a jal back is remembered, and guessed wrong every time when the guess is "does not jump"', () => {
  const all = [];
  for (let round = 0; round < 3; round++) all.push({address: 0x10000, word: addi(6, 6, 1), regs: null}, {address: 0x10004, word: jal(-4), regs: null});
  assert.equal(cycles(all, 0x10000, {guess: 'counter'}).wrong, 0);
  assert.equal(cycles(all, 0x10000).wrong, 3);
});
