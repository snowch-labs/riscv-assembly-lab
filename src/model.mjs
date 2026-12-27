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
//   every branch and jump is decided in E. Until then the processor fetches what it guessed would come
//   next. A wrong guess throws away the 2 instructions it fetched, and costs 2 cycles.
// The guess (Chapter 12 changes it, `rules.guess`):
//   'not', the default: every branch and jump is guessed not to jump;
//   'counter': the processor keeps a count from 0 to 3 for each branch and `jal`. It guesses "jumps" at 2
//   or 3, adds 1 when the branch jumped and takes 1 off when it did not. After two jumps in a row the count
//   is 3, and one surprise does not change the guess. From 2 or 1, one surprise does. A branch it has not met yet starts at 2 when it goes back, as a loop
//   does, and at 1 when it goes forward. A `jalr` is guessed not to jump, as with 'not'.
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
  return {kind, size, reads: reads.filter(Boolean), writes, load: kind === 'load', jumps: ['branch', 'jal', 'jalr'].includes(kind)};
}

// Where a branch or `jal` jumps to, from its number, or undefined for any other instruction.
export function target(word, address) {
  const op = word & 0x7f;
  let offset;
  if (op === 0x63) offset = (word >>> 31 & 1) << 12 | (word >>> 7 & 1) << 11 | (word >>> 25 & 0x3f) << 5 | (word >>> 8 & 0xf) << 1, offset = offset << 19 >> 19;
  else if (op === 0x6f) offset = (word >>> 31 & 1) << 20 | (word >>> 12 & 0xff) << 12 | (word >>> 20 & 1) << 11 | (word >>> 21 & 0x3ff) << 1, offset = offset << 11 >> 11;
  return offset === undefined ? undefined : address + offset;
}

// The rules of guessing, by name, for the panel.
export const GUESS_NAMES = {not: 'guess that a branch does not jump', counter: 'count up from 0 to 3 when a branch jumps and down when it does not, and guess "jumps" at 2 or 3'};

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
// two rows that were thrown away: the instructions that the processor fetched because of its guess.
// `next` is the address that came after the last instruction, when the program went on to its last lines.
// `rules` is the lesson's `model` field: true, or {guess: 'counter'}.
export function cycles(ran, next, rules = {}) {
  const guess = rules?.guess ?? 'not', counts = new Map(), branches = new Map(), rows = [];
  let before = null, waits = 0, jumps = 0, guesses = 0;
  // Whether a branch or jump that went on to `to` was guessed wrong. Each one that is decided is kept, for the panel.
  const decide = (row, to) => {
    const {address, what} = row, jumped = to !== address + what.size, goes = target(row.word, address);
    let guessed = false;
    if (guess === 'counter' && goes !== undefined) {
      const count = counts.get(address) ?? (goes < address ? 2 : 1);
      guessed = count >= 2;
      counts.set(address, Math.max(0, Math.min(3, count + (jumped ? 1 : -1))));
    }
    guesses++;
    if (!branches.has(address)) branches.set(address, {address, times: []});
    branches.get(address).times.push({jumped, guessed, wrong: guessed !== jumped});
    return guessed !== jumped && {from: guessed ? goes : address + what.size};
  };
  // The two that the guess fetched, while the jump was decided. The first was fetched when the jump left
  // fetch, and waits there with it; the second was fetched as the jump went to execute.
  const throwAway = (jump, from) => {
    jumps++;
    const first = [];
    for (let at = jump.enter; at < jump.execute; at++) first.push([at, 'F', at > jump.enter]);
    rows.push({address: from, thrown: true, cells: [...first, [jump.execute, 'D']]});
    rows.push({address: from + jump.what.size, thrown: true, cells: [[jump.execute, 'F']]});
  };
  for (const item of ran) {
    const what = decode(item.word);
    let fetch, enter, execute;
    if (!before) { fetch = 1; enter = 2; execute = 3; }
    else {
      const wrong = before.what.jumps && decide(before, item.address);
      const waiting = before.what.load && before.what.writes && what.reads.includes(before.what.writes);
      if (wrong) {
        throwAway(before, wrong.from);
        fetch = before.execute + 1;
      // Fetch takes the next one when the one before has gone on to decode. So two are never in fetch at once.
      } else fetch = Math.max(before.fetch + 1, before.enter);
      if (waiting) waits++;
      enter = Math.max(fetch + 1, before.execute);
      execute = Math.max(enter + 1, before.execute + 1 + (waiting ? 1 : 0));
    }
    const cells = [];
    for (let at = fetch; at < enter; at++) cells.push([at, 'F', at > fetch]);
    for (let at = enter; at < execute; at++) cells.push([at, 'D', at > enter]);
    cells.push([execute, 'E'], [execute + 1, 'M'], [execute + 2, 'W']);
    const row = {address: item.address, word: item.word, cells, fetch, enter, execute, what};
    rows.push(row);
    before = row;
  }
  // A last instruction that jumps to the last lines is decided too. A wrong guess there still throws two away,
  // and the lines after it start 2 cycles later.
  const last = before, final = last && next !== undefined && last.what.jumps && decide(last, next);
  if (final) throwAway(last, final.from);
  const counted = rows.filter(row => !row.thrown);
  return {rows, instructions: counted.length, cycles: counted.length ? last.execute + 2 + (final ? 2 : 0) : 0, waits, jumps, lost: 2 * jumps,
    guess, guesses, wrong: jumps, branches: [...branches.values()]};
}

// The numbers that a check can ask about.
// A program that ran too long to count is over every limit.
export const summary = ({instructions, cycles: all, waits, jumps, lost, guesses, wrong}, cut = false) => cut
  ? {instructions: Infinity, cycles: Infinity, waits: Infinity, jumps: Infinity, lost: Infinity, guesses: Infinity, wrong: Infinity, cut}
  : {instructions, cycles: all, waits, jumps, lost, guesses, wrong};
