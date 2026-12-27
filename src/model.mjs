// SPDX-License-Identifier: MIT
// A model of a small processor, for the chapters of the part "How a processor gets fast".
// The runtime runs each instruction correctly and has no idea of time. So the page records
// which instructions ran, by stepping through the program, and this model works out how
// many cycles a simple processor would need for them. It is one teaching processor with
// fixed rules, not the processor that ran the program, and the page says so wherever it
// shows a number from here. No page code, so tests can use it.
//
// The rules (plans/how-a-processor-gets-fast.md):
//   five stages, F D E M W, one cycle each, and one instruction enters each cycle;
//   a result goes from E straight to the next instruction, so it does not wait;
//   a loaded value is ready one cycle later: the next instruction, if it uses it, waits 1 cycle in D;
//   every branch and jump is decided in E. Until then the processor fetches the instruction that it
//   guessed. A wrong guess throws away the 2 instructions fetched after it, and costs 2 cycles.
// The guess follows a rule (GUESSES). Chapter 11 always guesses "does not jump".
// The last lines that end the program are not counted.

export const STAGES = ['F', 'D', 'E', 'M', 'W'];
export const STAGE_NAMES = {F: 'fetch', D: 'decode', E: 'execute', M: 'memory', W: 'write back'};
// A program that runs longer than this is cut, and the page says so.
export const LIMIT = 2000;

// What an instruction reads and writes, from its number. Only what the rules need.
export function decode(word) {
  const op = word & 0x7f, rd = word >>> 7 & 31, rs1 = word >>> 15 & 31, rs2 = word >>> 20 & 31;
  const size = (word & 3) === 3 ? 4 : 2;
  const kind = {0x33: 'r', 0x3b: 'r', 0x13: 'i', 0x1b: 'i', 0x03: 'load', 0x23: 'store', 0x63: 'branch', 0x6f: 'jal', 0x67: 'jalr', 0x37: 'u', 0x17: 'u'}[size === 4 ? op : -1] ?? 'other';
  const reads = {r: [rs1, rs2], i: [rs1], load: [rs1], store: [rs1, rs2], branch: [rs1, rs2], jalr: [rs1]}[kind] ?? [];
  const writes = ['r', 'i', 'load', 'jal', 'jalr', 'u'].includes(kind) ? rd : 0;
  return {kind, size, reads: reads.filter(Boolean), writes, load: kind === 'load', jumps: ['branch', 'jal', 'jalr'].includes(kind), by: by(kind, word)};
}

// How far a branch or a `jal` goes, from its number. A `jalr` goes to an address in a register: null.
function by(kind, word) {
  if (kind === 'branch') return (word >> 31 << 12) | (word >>> 7 & 1) << 11 | (word >>> 25 & 63) << 5 | (word >>> 8 & 15) << 1;
  if (kind === 'jal') return (word >> 31 << 20) | (word >>> 12 & 255) << 12 | (word >>> 20 & 1) << 11 | (word >>> 21 & 1023) << 1;
  return kind === 'jalr' ? null : undefined;
}

// The rules for a guess, one for each lesson of Chapter 12. Each is a function that makes a guesser:
// given a branch and its address, it says whether the processor guesses that it jumps, and it learns
// what the branch did. A branch that goes back is usually a loop. A `jalr` goes to an address that is
// not in its number, so every rule guesses that it does not jump.
const back = what => what.by !== null && what.by < 0;
export const GUESSES = {
  // Chapter 11: never jumps.
  never: () => ({guess: () => false, learn() {}}),
  // A branch back jumps, a branch forward does not.
  backwards: () => ({guess: back, learn() {}}),
  // What each branch did the last time. A branch that has not run yet is guessed as by "backwards".
  last: () => {
    const done = new Map();
    return {guess: (what, address) => what.by !== null && (done.get(address) ?? back(what)), learn(what, address, jumped) { done.set(address, jumped); }};
  },
  // A counter of 2 bits for each branch, from 0 to 3. From 2 up it guesses "jumps". Each jump counts up,
  // each time it does not jump counts down. Once a branch has gone the same way twice, one wrong guess does not
  // change the guess.
  // A branch that has not run yet starts next to the middle, on the side that the rule "backwards" gives.
  counter: () => {
    const counts = new Map(), count = (what, address) => counts.get(address) ?? (back(what) ? 2 : 1);
    return {
      guess: (what, address) => what.by !== null && count(what, address) >= 2,
      learn(what, address, jumped) { if (what.by !== null) counts.set(address, Math.max(0, Math.min(3, count(what, address) + (jumped ? 1 : -1)))); },
    };
  },
};
// The rule of a lesson's field `model`: `true` in Chapter 11, `{guess: 'backwards'}` in Chapter 12.
export const ruleOf = model => (model && typeof model === 'object' && model.guess) || 'never';

// The line where the program's last lines begin (ENDING in content/system.mjs), or 0. They end every
// program, and counting them would add the same 3 instructions to every number in the lessons.
export function endingLine(source) {
  const lines = source.split('\n').map(line => line.replace(/#.*/, '').trim().replace(/\s+/g, ' '));
  for (let i = lines.length - 3; i >= 0; i--) if (lines[i] === 'li a0, 0' && lines[i + 1] === 'li a7, 93' && lines[i + 2] === 'ecall') return i + 1;
  return 0;
}

// Steps through the program that was built, and records each instruction that runs: its address, its
// number and the registers before it. `ask(name, data)` is a request to the runtime. `build` is the
// runtime's reply to the build. Stops before the last lines, at the end, or after LIMIT instructions.
export async function record(ask, build, source, limit = LIMIT) {
  const words = new Map(build.code.map(({address, word}) => [address, word])), end = endingLine(source);
  const start = build.labels?.find(({name}) => name === '_start')?.address ?? build.code[0]?.address;
  const ran = [];
  let pc = start, regs = null, state = await ask('step', {restart: true});
  for (;;) {
    // There is nowhere to type, so a program that reads finds the end of its input.
    if (state.waiting) state = await ask('end');
    if (state.ran === undefined) break;
    ran.push({address: pc, word: words.get(pc) ?? 0, regs});
    // Where the last instruction went, so that a jump to the last lines still counts.
    if (end && state.live && state.line === end) return {ran, cut: false, ending: true, next: Number(state.pc)};
    if (!state.live || state.end?.signal) return {ran, cut: false, ending: Boolean(end)};
    if (ran.length >= limit) return {ran, cut: true, ending: Boolean(end)};
    regs = state.regs; pc = Number(state.pc);
    state = await ask('step');
  }
  return {ran, cut: false, ending: Boolean(end)};
}

// The cycles of the model processor for the instructions that ran. Each row is one instruction, with the
// cycle of each stage it is in. A stage that lasts more than one cycle is waiting. After a wrong guess come
// two rows that were thrown away: the processor had fetched them because of its guess. `next` is the address
// that came after the last instruction, when the program went on to its last lines. `rule` names the guess
// (GUESSES). Each time a branch or jump ran, `branches` has its address, whether it jumped, and the guess.
export function cycles(ran, next, rule = 'never') {
  const rows = [], branches = [], guesser = GUESSES[rule]();
  let before = null, waits = 0, jumps = 0, wrong = 0;
  // Decides the guess for a branch that ran, when it is known where it went. Returns true for a wrong guess.
  const decide = (jump, to) => {
    const jumped = to !== jump.address + jump.what.size, guess = guesser.guess(jump.what, jump.address);
    guesser.learn(jump.what, jump.address, jumped);
    branches.push({address: jump.address, jumped, guess});
    if (jumped) jumps++;
    if (guess === jumped) return false;
    wrong++;
    throwAway(jump, guess ? jump.address + jump.what.by : jump.address + jump.what.size);
    return true;
  };
  // The two that the guess fetched while the branch was decided: from `at` on in memory. The first was
  // fetched when the branch left fetch, and waits there with it; the second as the branch went to execute.
  const throwAway = (jump, at) => {
    const first = [];
    for (let cycle = jump.enter; cycle < jump.execute; cycle++) first.push([cycle, 'F', cycle > jump.enter]);
    rows.push({address: at, thrown: true, cells: [...first, [jump.execute, 'D']]});
    rows.push({address: at + 4, thrown: true, cells: [[jump.execute, 'F']]});
  };
  for (const item of ran) {
    const what = decode(item.word);
    let fetch, enter, execute;
    if (!before) { fetch = 1; enter = 2; execute = 3; }
    else {
      const waiting = before.what.load && before.what.writes && what.reads.includes(before.what.writes);
      // After a wrong guess the right instruction is fetched when the branch has been decided.
      if (before.what.jumps && decide(before, item.address)) fetch = before.execute + 1;
      // Fetch takes the next one when the one before has gone on to decode. So two are never in fetch at once.
      else fetch = Math.max(before.fetch + 1, before.enter);
      if (waiting) waits++;
      enter = Math.max(fetch + 1, before.execute);
      execute = Math.max(enter + 1, before.execute + 1 + (waiting ? 1 : 0));
    }
    const cells = [];
    for (let at = fetch; at < enter; at++) cells.push([at, 'F', at > fetch]);
    for (let at = enter; at < execute; at++) cells.push([at, 'D', at > enter]);
    cells.push([execute, 'E'], [execute + 1, 'M'], [execute + 2, 'W']);
    const row = {address: item.address, cells, fetch, enter, execute, what};
    rows.push(row);
    before = row;
  }
  // A last branch that goes on to the last lines is decided too. A wrong guess there throws two away,
  // and the lines after it start 2 cycles later.
  const last = before, final = Boolean(last && next !== undefined && last.what.jumps) && decide(last, next);
  const counted = rows.filter(row => !row.thrown);
  return {rows, branches, rule, instructions: counted.length, cycles: counted.length ? last.execute + 2 + (final ? 2 : 0) : 0, waits, jumps, wrongGuesses: wrong, lost: 2 * wrong};
}

// The numbers that a check can ask about.
// A program that ran too long to count is over every limit.
export const summary = ({instructions, cycles: all, waits, jumps, wrongGuesses, lost}, cut = false) => cut ? {instructions: Infinity, cycles: Infinity, waits: Infinity, jumps: Infinity, wrongGuesses: Infinity, lost: Infinity, cut}
  : {instructions, cycles: all, waits, jumps, wrongGuesses, lost};
