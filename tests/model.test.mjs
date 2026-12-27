// SPDX-License-Identifier: MIT
// The model processor of the part "How a processor gets fast", without a runtime. Every number that
// plans/how-a-processor-gets-fast.md gives for Chapter 11 is here.
import test from 'node:test';
import assert from 'node:assert/strict';
import {GUESSES, cached, cacheOf, cycles, decode, endingLine, ruleOf, summary} from '../src/model.mjs';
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
  assert.deepEqual(decode(add(7, 5, 6)), {kind: 'r', size: 4, reads: [5, 6], writes: 7, load: false, jumps: false, by: undefined});
  assert.deepEqual(decode(ld(5, 7, 0)), {kind: 'load', size: 4, reads: [7], writes: 5, load: true, jumps: false, by: undefined, base: 7, offset: 0});
  assert.deepEqual([decode(ld(5, 7, -8)).offset, decode(ld(5, 7, 2040)).offset], [-8, 2040]);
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

// Chapter 12: the guess follows a rule. A small interpreter runs the programs of the lessons, so that the
// numbers come from loops as they are written, with the addresses that the branches really have.
const T = {t0: 5, t1: 6, t2: 7, t3: 28, t4: 29, t5: 30, t6: 31};
function interpret(lines, memory = []) {
  const labels = {}, code = [];
  for (const line of lines) if (line.endsWith(':')) labels[line.slice(0, -1)] = 4 * code.length; else code.push(line.split(/[ ,()]+/).filter(Boolean));
  const reg = new Map(), get = name => name === 'x0' ? 0 : reg.get(name) ?? 0, set = (name, value) => { if (name !== 'x0') reg.set(name, value); };
  const out = [], regs = () => { const all = Array(32).fill(0n); for (const [name, value] of reg) all[T[name]] = BigInt(value); return all; };
  for (let pc = 0; pc < 4 * code.length && out.length < 5000;) {
    const before = regs();
    const [op, a, b, c] = code[pc / 4], to = label => labels[label];
    const branch = {beq: (x, y) => x === y, bne: (x, y) => x !== y, blt: (x, y) => x < y, bge: (x, y) => x >= y}[op];
    // The number of each instruction, with the parts that the model reads: registers, and how far a branch goes.
    const r = name => name === 'x0' ? 0 : T[name];
    let word, nextPc = pc + 4;
    if (branch) {
      const off = to(c) - pc, f3 = {beq: 0, bne: 1, blt: 4, bge: 5}[op];
      word = (off >> 12 & 1) << 31 | (off >> 5 & 63) << 25 | r(b) << 20 | r(a) << 15 | f3 << 12 | (off >> 1 & 15) << 8 | (off >> 11 & 1) << 7 | 0x63;
      if (branch(get(a), get(b))) nextPc = to(c);
    } else if (op === 'j') {
      const off = to(a) - pc;
      word = (off >> 20 & 1) << 31 | (off >> 1 & 1023) << 21 | (off >> 11 & 1) << 20 | (off >> 12 & 255) << 12 | 0x6f;
      nextPc = to(a);
    } else if (op === 'ld') { word = ld(r(a), r(c), Number(b)); set(a, memory[(get(c) + Number(b)) / 8]); }
    else if (op === 'sd') word = (Number(b) >> 5 & 127) << 25 | r(a) << 20 | r(c) << 15 | 3 << 12 | (Number(b) & 31) << 7 | 0x23;
    else if (op === 'li') { word = addi(r(a), 0, Number(b)); set(a, Number(b)); }
    else if (op === 'addi') { word = addi(r(a), r(b), Number(c)); set(a, get(b) + Number(c)); }
    else if (op === 'andi') { word = addi(r(a), r(b), Number(c)); set(a, get(b) & Number(c)); }
    else if (op === 'add') { word = add(r(a), r(b), r(c)); set(a, get(b) + get(c)); }
    else if (op === 'slt') { word = add(r(a), r(b), r(c)); set(a, get(b) < get(c) ? 1 : 0); }
    else throw Error(op);
    out.push({address: 0x10000 + pc, word, regs: before});
    pc = nextPc;
  }
  return {ran: out, regs: Object.fromEntries(reg), next: 0x10000 + 4 * code.length};
}
const guessed = (lines, rule, memory) => { const {ran, next} = interpret(lines, memory); return cycles(ran, next, rule); };
// How many guesses were wrong for the branch on the given line of the program (labels do not count).
const wrongAt = (model, index) => model.branches.filter(({address, jumped, guess}) => address === 0x10000 + 4 * index && jumped !== guess).length;

const tenRounds = ['li t0, 10', 'li t1, 0', 'loop:', 'addi t1, t1, 2', 'addi t0, t0, -1', 'bne t0, x0, loop'];
test('a branch knows how far it goes', () => {
  const {ran} = interpret(tenRounds);
  assert.equal(decode(ran[4].word).by, -8);
  assert.equal(decode(0x6f).by, 0);
  assert.equal(decode(0x67).by, null);
});

test('lesson 12.1: a loop of 10 rounds, wrong 9 times with "does not jump", and once with "backwards"', () => {
  assert.equal(guessed(tenRounds, 'never').wrongGuesses, 9);
  assert.equal(guessed(tenRounds, 'backwards').wrongGuesses, 1);
  // The old rule is still the rule of Chapter 11: a wrong guess is a jump.
  const never = guessed(tenRounds, 'never'), back = guessed(tenRounds, 'backwards');
  assert.deepEqual([never.jumps, never.lost, never.cycles], [9, 18, 54]);
  assert.deepEqual([back.jumps, back.lost, back.cycles], [9, 2, 38]);
  // The wrong guess in the last round fetched the start of the loop, which was thrown away.
  assert.deepEqual(back.rows.filter(row => row.thrown).map(row => row.address), [0x10008, 0x1000c]);
  for (const model of [never, back]) { oneInEachStage(model); summed(model); }
});

// Adds t2 to t1, `inner` times in each of `outer` rounds.
const nested = (outer, inner) => ['li t2, 5', `li t0, ${outer}`, 'li t1, 0', 'outer:', `li t3, ${inner}`, 'inner:', 'add t1, t1, t2', 'addi t3, t3, -1', 'bne t3, x0, inner', 'addi t0, t0, -1', 'bne t0, x0, outer'];
test('lesson 12.1, the fix: the longer loop inside is wrong less often', () => {
  assert.equal(interpret(nested(6, 2)).regs.t1, 60);
  assert.equal(guessed(nested(6, 2), 'backwards').wrongGuesses, 7);
  assert.equal(guessed(nested(2, 6), 'backwards').wrongGuesses, 3);
  assert.equal(guessed(nested(1, 12), 'backwards').wrongGuesses, 2);
  // Under the rule of Chapter 11 the swap does not help much: 6 x 1 + 5 jumps against 2 x 5 + 1.
  assert.deepEqual([guessed(nested(6, 2), 'never').wrongGuesses, guessed(nested(2, 6), 'never').wrongGuesses], [11, 11]);
});

test('lesson 12.2: a loop of 4 rounds inside a loop of 3, remembered', () => {
  const lines = nested(3, 4), inner = 6;
  assert.equal(wrongAt(guessed(lines, 'backwards'), inner), 3);
  // Remembering only the last time: wrong at the end of each run, and at the start of the next two.
  assert.equal(wrongAt(guessed(lines, 'last'), inner), 5);
  // The counter changes its guess only after two wrong guesses in a row: the 3 ends only.
  const counter = guessed(lines, 'counter');
  assert.equal(wrongAt(counter, inner), 3);
  // The outer branch: back, jumps twice, then not. Wrong once.
  assert.equal(wrongAt(counter, 8), 1);
  oneInEachStage(counter); summed(counter);
});

// Adds t2 in every round, and t4 too in every other round: a branch that changes its way each time.
const everyOther = ['li t2, 5', 'li t4, 1', 'li t0, 8', 'li t1, 0', 'loop:', 'add t1, t1, t2', 'andi t3, t0, 1', 'beq t3, x0, skip', 'add t1, t1, t4', 'skip:', 'addi t0, t0, -1', 'bne t0, x0, loop'];
const bothInOne = ['li t2, 5', 'li t4, 1', 'li t0, 4', 'li t1, 0', 'loop:', 'add t1, t1, t2', 'add t1, t1, t2', 'add t1, t1, t4', 'addi t0, t0, -1', 'bne t0, x0, loop'];
test('lesson 12.2, the fix: a branch that changes its way every round is wrong every time', () => {
  assert.equal(interpret(everyOther).regs.t1, 44);
  assert.equal(interpret(bothInOne).regs.t1, 44);
  const model = guessed(everyOther, 'counter');
  assert.equal(wrongAt(model, 6), 8);
  assert.equal(model.wrongGuesses, 9);
  assert.equal(guessed(everyOther, 'last').wrongGuesses, 9);
  assert.equal(guessed(everyOther, 'backwards').wrongGuesses, 5);
  assert.equal(guessed(bothInOne, 'counter').wrongGuesses, 1);
  // A wrong guess "jumps" throws away the two at the label, not the two after the branch.
  const thrown = model.rows.filter(row => row.thrown).map(row => row.address);
  assert.ok(thrown.includes(0x10000 + 4 * 9));
  oneInEachStage(model); summed(model);
});

const mixed = [7, 2, 9, 4, 4, 1, 6, 3, 8, 5];
const oddWithBranch = ['la', 'li t1, 10', 'li t2, 0', 'loop:', 'ld t3, 0(t0)', 'andi t3, t3, 1', 'beq t3, x0, even', 'addi t2, t2, 1', 'even:', 'addi t0, t0, 8', 'addi t1, t1, -1', 'bne t1, x0, loop'];
const oddNoBranch = ['la', 'li t1, 10', 'li t2, 0', 'loop:', 'ld t3, 0(t0)', 'andi t3, t3, 1', 'add t2, t2, t3', 'addi t0, t0, 8', 'addi t1, t1, -1', 'bne t1, x0, loop'];
const list = lines => lines.map(line => line === 'la' ? 'li t0, 0' : line);
test('lesson 12.3: no rule guesses a branch on the data well, and without it nothing is guessed', () => {
  assert.equal(interpret(list(oddWithBranch), mixed).regs.t2, 5);
  assert.equal(interpret(list(oddNoBranch), mixed).regs.t2, 5);
  const counts = Object.fromEntries(['never', 'backwards', 'last', 'counter'].map(rule => [rule, wrongAt(guessed(list(oddWithBranch), rule, mixed), 5)]));
  assert.deepEqual(counts, {never: 5, backwards: 5, last: 8, counter: 8});
  assert.equal(guessed(list(oddNoBranch), 'counter', mixed).wrongGuesses, 1);
});

test('the task of Chapter 12: a branch on the data inside the loop, and the same count with slt', () => {
  const numbers = [6, 3, 8, 2, 9, 5, 7, 1];
  const above = ['li t0, 0', 'li t1, 8', 'li t4, 5', 'li t2, 0', 'loop:', 'ld t3, 0(t0)', 'bge t4, t3, small', 'addi t2, t2, 1', 'small:', 'addi t0, t0, 8', 'addi t1, t1, -1', 'bne t1, x0, loop'];
  const sltd = above.map(line => line === 'bge t4, t3, small' ? 'slt t3, t4, t3' : line === 'addi t2, t2, 1' ? 'add t2, t2, t3' : line).filter(line => line !== 'small:');
  assert.equal(interpret(above, numbers).regs.t2, 4);
  assert.equal(interpret(sltd, numbers).regs.t2, 4);
  assert.equal(guessed(above, 'counter', numbers).wrongGuesses, 5);
  assert.equal(guessed(sltd, 'counter', numbers).wrongGuesses, 1);
});

test('lesson 12.3: the bits of 0xa5, and of 0x0f', () => {
  // The branch jumps for a bit that is 1, from the lowest bit up. It goes forward, so the counter starts at 1.
  const wrong = bits => {
    const counter = GUESSES.counter(), what = {by: 8};
    return bits.filter(bit => { const jumped = bit === 1, guess = counter.guess(what, 0); counter.learn(what, 0, jumped); return guess !== jumped; }).length;
  };
  const low = value => Array.from({length: 8}, (_, i) => value >> i & 1);
  assert.deepEqual(low(0xa5), [1, 0, 1, 0, 0, 1, 0, 1]);
  assert.equal(wrong(low(0xa5)), 6);
  assert.equal(wrong(low(0x0f)), 3);
  // "Backwards" guesses that a branch forward does not jump: wrong once for each 1.
  assert.equal(low(0xa5).filter(Boolean).length, 4);
});

test('lesson 12.3, the program to fix: 6 wrong guesses, and 1 without the branch', () => {
  const nums = [4, 11, 6, 13, 9, 2];
  const odd = ['li t5, 0', 'li t6, 6', 'li t4, 0', 'loop:', 'ld t0, 0(t5)', 'andi t0, t0, 1', 'beq t0, x0, skip', 'addi t4, t4, 1', 'skip:', 'addi t5, t5, 8', 'addi t6, t6, -1', 'bne t6, x0, loop'];
  const added = odd.filter(line => !['beq t0, x0, skip', 'skip:'].includes(line)).map(line => line === 'addi t4, t4, 1' ? 'add t4, t4, t0' : line);
  assert.equal(interpret(odd, nums).regs.t4, 3);
  assert.equal(interpret(added, nums).regs.t4, 3);
  assert.equal(guessed(odd, 'counter', nums).wrongGuesses, 6);
  assert.equal(guessed(added, 'counter', nums).wrongGuesses, 1);
});

test('every page of the model names a rule that the model has', async () => {
  const {COURSE} = await import('../content/course.mjs');
  const pages = COURSE.chapters.flatMap(chapter => [...chapter.lessons, chapter.task, chapter.practice, chapter.second]).filter(page => page?.model);
  assert.ok(pages.length >= 11);
  for (const page of pages) assert.ok(page.model === true || GUESSES[ruleOf(page.model)] && (!page.model.cache || [1, 2].includes(cacheOf(page.model).ways)), page.id);
});

// Chapter 13: the cache. The numbers of the lists start at address 0 here, which is where `.balign 128` would put them.
// On the runtime the data starts at an address that depends on the program. The lessons put `.balign 128` before
// their data, so their lists start at line 0 there too. tests/attempts.mjs checks the counts again there.
const cachedRun = (lines, memory, cache = {cache: true}) => { const {ran, next} = interpret(lines, memory); return cycles(ran, next, 'counter', cacheOf(cache)); };
const sumList = (count, step) => ['li t0, 0', `li t1, ${count}`, 'li t2, 0', 'loop:', 'ld t3, 0(t0)', 'add t2, t2, t3', `addi t0, t0, ${step}`, 'addi t1, t1, -1', 'bne t1, x0, loop'];
const numbers = length => Array.from({length}, (_, i) => i + 1);

test('a load finds its address from the register before it and the number inside', () => {
  const model = cachedRun(sumList(3, 8), numbers(3));
  assert.deepEqual(model.memory.loads.map(load => load.at), [0, 8, 16]);
  assert.deepEqual(model.memory.loads.map(load => load.hit), [false, true, true]);
  // A store is counted and leaves the cache as it was.
  const stored = cachedRun(['li t0, 0', 'li t1, 7', 'sd t1, 32(t0)', 'ld t2, 32(t0)'], Array(8).fill(1));
  assert.deepEqual([stored.memory.stores, stored.misses], [1, 1]);
});

test('a miss waits 10 cycles, and the cycles still add up with no stage used twice', () => {
  const one = cachedRun(['li t0, 0', 'ld t3, 0(t0)', 'addi t1, t1, 1'], [5]);
  assert.deepEqual([one.instructions, one.misses, one.cycles], [3, 1, 3 + 4 + 10]);
  // A use straight after a load that missed waits the 10 cycles and the 1 of the load.
  const used = cachedRun(['li t0, 0', 'ld t3, 0(t0)', 'add t1, t1, t3'], [5]);
  assert.deepEqual([used.waits, used.cycles], [1, 3 + 4 + 1 + 10]);
  for (const model of [one, used, cachedRun(sumList(8, 32), numbers(32)), cachedRun(sumList(8, 8), numbers(8))]) {
    oneInEachStage(model);
    assert.equal(model.cycles, model.instructions + 4 + model.waits + model.lost + model.missed);
  }
  // Without a cache nothing changes: the numbers of Chapters 11 and 12 stay.
  assert.equal(cycles(interpret(sumList(8, 8), numbers(8)).ran).misses, undefined);
  assert.deepEqual(summary(cycles(interpret(sumList(8, 8), numbers(8)).ran)).misses, 0);
});

test('lesson 13.1: 8 numbers side by side miss twice, and 32 bytes apart every time', () => {
  const near = cachedRun(sumList(8, 8), numbers(8)), apart = cachedRun(sumList(8, 32), numbers(32));
  assert.equal(interpret(sumList(8, 8), numbers(8)).regs.t2, 36);
  assert.deepEqual([near.loads, near.misses], [8, 2]);
  assert.deepEqual([apart.loads, apart.misses], [8, 8]);
  assert.equal(apart.cycles - near.cycles, 60);
});

// An 8 by 8 table of numbers of 8 bytes, row after row: a row is 64 bytes, two lines of the cache.
const byRows = ['li t5, 0', 'li t4, 8', 'li t2, 0', 'row:', 'li t1, 8', 'col:', 'ld t3, 0(t5)', 'add t2, t2, t3', 'addi t5, t5, 8', 'addi t1, t1, -1', 'bne t1, x0, col', 'addi t4, t4, -1', 'bne t4, x0, row'];
const byColumns = ['li t6, 0', 'li t4, 8', 'li t2, 0', 'col:', 'addi t5, t6, 0', 'li t1, 8', 'row:', 'ld t3, 0(t5)', 'add t2, t2, t3', 'addi t5, t5, 64', 'addi t1, t1, -1', 'bne t1, x0, row', 'addi t6, t6, 8', 'addi t4, t4, -1', 'bne t4, x0, col'];
test('lesson 13.2: a table by rows misses 16 times, and by columns 64 times', () => {
  assert.equal(interpret(byRows, numbers(64)).regs.t2, 2080);
  assert.equal(interpret(byColumns, numbers(64)).regs.t2, 2080);
  assert.deepEqual([cachedRun(byRows, numbers(64)).misses, cachedRun(byColumns, numbers(64)).misses], [16, 64]);
  // Going down a column, the rows use lines 0 and 2 in turn, each time with another address.
  assert.deepEqual(cachedRun(byColumns, numbers(64)).memory.loads.slice(0, 4).map(load => load.set), [0, 2, 0, 2]);
});

// a[i] + b[i] for two lists of 16 numbers, the second `gap` bytes after the start of the first.
const twoLists = gap => ['li t5, 0', `li t6, ${gap}`, 'li t1, 16', 'li t2, 0', 'loop:', 'ld t3, 0(t5)', 'ld t4, 0(t6)', 'add t2, t2, t3', 'add t2, t2, t4', 'addi t5, t5, 8', 'addi t6, t6, 8', 'addi t1, t1, -1', 'bne t1, x0, loop'];
const lists = gap => { const all = []; for (let i = 0; i < 16; i++) { all[i] = i + 1; all[gap / 8 + i] = 100 + i; } return all; };
test('lesson 13.3: two lists 128 bytes apart push each other out, 32 times; 32 bytes more and 8', () => {
  assert.equal(interpret(twoLists(128), lists(128)).regs.t2, 136 + 1720);
  assert.equal(cachedRun(twoLists(128), lists(128)).misses, 32);
  assert.equal(cachedRun(twoLists(160), lists(160)).misses, 8);
  assert.equal(interpret(twoLists(160), lists(160)).regs.t2, 136 + 1720);
});

const threeLists = (b, c) => ['li t5, 0', `li t6, ${b}`, `li t0, ${c}`, 'li t1, 16', 'li t2, 0', 'loop:', 'ld t3, 0(t5)', 'ld t4, 0(t6)', 'add t2, t2, t3', 'add t2, t2, t4', 'ld t3, 0(t0)', 'add t2, t2, t3', 'addi t5, t5, 8', 'addi t6, t6, 8', 'addi t0, t0, 8', 'addi t1, t1, -1', 'bne t1, x0, loop'];
test('lesson 13.4: two places in each set keep both lists, but not three', () => {
  const twoWays = {cache: {ways: 2}};
  assert.equal(cachedRun(twoLists(128), lists(128), twoWays).misses, 8);
  assert.deepEqual(cached(interpret(twoLists(128), lists(128)).ran, cacheOf(twoWays)).sets, 2);
  const three = (b, c) => cachedRun(threeLists(b, c), Array(64).fill(1), twoWays).misses;
  assert.equal(three(128, 256), 48);
  assert.equal(three(128, 288), 12);
});
