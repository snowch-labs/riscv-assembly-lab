// SPDX-License-Identifier: MIT
// Threads that share one program's memory, for a page that steps them in the order that the
// learner chooses (runtime-riscv: "Threads"). No page code here but the drawing of each
// thread's box, so tests can use the rest.
//
// A lesson or a fix names its threads in `threads`: {start, turns, stores}.
//   start   one {entry, regs} for each thread. `entry` is a label among the instructions, and
//           `_start` if not given. `regs` sets registers, such as {a0: 3}.
//   turns   Run's order: a letter for each line that a thread runs, such as 'AABB', or an entry
//           {drain: 'A', label: 'flag'} that lets the waiting store of thread A to that label reach memory
//           ({drain: 'A', index: 1} names it by its place among the stores that wait, oldest first). After the
//           list the threads that are still live take turns, one line each, A first.
//   stores  'wait' gives each thread a store buffer (Chapter 18). 'memory' if not given.
export const LETTERS = ['A', 'B', 'C', 'D'];
export const letter = number => LETTERS[number];
export const numberOf = name => LETTERS.indexOf(name);

// What the runtime needs at the first step: entries and registers by number.
export function setUp(spec) {
  return (spec.start ?? [{}, {}]).map(({entry = '_start', regs = {}}) => ({entry, regs: Object.fromEntries(Object.entries(regs).map(([name, value]) => [name, BigInt(value)]))}));
}
// Run's turns, as runtime requests: {thread} for a line, {thread, drain} for a store.
export const turnsOf = spec => (typeof spec.turns === 'string' ? [...spec.turns] : spec.turns ?? []).map(turn =>
  typeof turn === 'string' ? {thread: numberOf(turn)} : {thread: numberOf(turn.drain), drain: turn.index ?? 0, ...(turn.label && {label: turn.label})});

// The orders in which a check runs a program of threads, beside the first run (turns of one
// instruction, from A). Each is a trial of the runtime with a name that a hint's `fails` can use.
// One thread first and the other first find a program that is right only when the threads meet.
export const ORDERS = [
  {name: 'turns of 2', turn: 2},
  {name: 'turns of 3', turn: 3},
  {name: 'B starts', order: [1], turn: 2},
  {name: 'A first', turn: 100000},
  {name: 'B first', order: Array(400).fill(1), turn: 1},
  // One thread runs six instructions for each one of the other, so a short gap in the other thread is found.
  {name: 'B faster', order: Array(70).fill([0, 1, 1, 1, 1, 1, 1]).flat(), turn: 1},
  {name: 'A faster', order: Array(70).fill([1, 0, 0, 0, 0, 0, 0]).flat(), turn: 1},
  // One thread goes ahead, as into a lock, and then the other one is faster: a lock given back too early is found.
  ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap(ahead => [
    {name: `A ahead by ${ahead}, then B faster`, order: [...Array(ahead).fill(0), ...Array(70).fill([0, 1, 1, 1, 1, 1, 1]).flat()], turn: 1},
    {name: `B ahead by ${ahead}, then A faster`, order: [...Array(ahead).fill(1), ...Array(70).fill([1, 0, 0, 0, 0, 0, 0]).flat()], turn: 1},
  ]),
];

// Where an address is: a label of the program, with + n inside it, or the number.
export function placeName(labels, address) {
  if (address === null || address === undefined) return '';
  const at = Number(address), found = labels.filter(({section}) => section !== '.text').find(({address: start, size}) => at >= start && at < start + Math.max(size, 1));
  return found ? `\`${found.name}\`${at > found.address ? ` + ${at - found.address}` : ''}` : String(at);
}

// A number of the bytes that wait, as the page shows it: 8 bytes as one number, else each byte.
export function waitingValue(bytes) {
  if (bytes.length === 8) return String(new DataView(new Uint8Array(bytes).buffer).getBigInt64(0, true));
  if (bytes.length === 4) return String(new DataView(new Uint8Array(bytes).buffer).getInt32(0, true));
  return [...bytes].join(', ');
}

// One line of a thread, as {thread}, or one of its stores, as {thread, drain}. The first request may also
// set the threads up. A line such as `la` is two instructions: the thread runs on until its next line.
// `code` is the build's list of instructions.
export async function lineStep(ask, code, data) {
  let state = await ask('step', data);
  if (data.drain !== undefined || !state.ran) return state;
  const all = code.filter(({line, file}) => line === state.ran && file === state.ranFile).map(({address}) => address);
  for (let at = all[0]; state.live && all.includes(Number(state.pc)) && Number(state.pc) > at;) {
    at = Number(state.pc);
    state = await ask('step', {thread: data.thread});
  }
  return state;
}
// The first step, with the set-up of the threads.
export const firstStep = (spec, turn) => ({restart: true, threads: setUp(spec), stores: spec.stores ?? 'memory', ...turn});
// Run's order: the lesson's turns, and then, without `to`, a line of each live thread in turn until the end.
// `read()` gives the memory that the page shows. It is read before a step that may end the program, because
// the memory of a program that has ended cannot be read. Returns the last state and those bytes.
// It stops after `most` lines, or after `ms` milliseconds, as a program that waits for ever would not end.
// `labels` are the build's, for a store that the turns name by its label. The stores that still wait in the last
// thread reach memory when it ends: `ending` holds them, for `bytes`.
export async function runTurns(ask, code, spec, {to = false, read = async () => null, stopped = () => false, most = 5000, ms = Infinity, labels = []} = {}) {
  const until = performance.now() + ms;
  let state = null, bytes = null, ending = [], count = 0, k = 0;
  const go = async ({label, ...turn}) => {
    const waiting = state?.threads[turn.thread]?.waiting ?? [];
    if (label) {
      const {address, size} = labels.find(item => item.name === label) ?? {};
      turn.drain = waiting.findIndex(store => store.address >= address && store.address < address + size);
    }
    // A store that is not there is skipped, as in a trial.
    if (turn.drain !== undefined && !(waiting.length > turn.drain && turn.drain >= 0)) return;
    if (state?.threads.filter(lane => lane.live).length === 1 && state.threads[turn.thread]?.live) { bytes = await read(); ending = waiting; }
    state = await lineStep(ask, code, state ? turn : firstStep(spec, turn));
    count++;
  };
  for (const turn of turnsOf(spec)) { if (stopped() || state && !state.live) break; await go(turn); }
  if (!to) while ((!state || state.live) && !stopped() && count < most && performance.now() < until) {
    const n = state ? state.threads.length : setUp(spec).length;
    while (state && !state.threads[k % n].live) k++;
    await go({thread: k % n});
    k++;
  }
  return {state, bytes, ending, count};
}

// What memory holds once the stores that wait have reached it, oldest first. `places` are {address} of the
// places that the page shows, and `list` their bytes.
export function withStores(places, list, stores) {
  if (!stores?.length || !list) return list;
  return list.map((held, n) => {
    if (!held) return held;
    const out = new Uint8Array(held), start = Number(places[n].address);
    for (const {address, bytes} of stores) bytes.forEach((byte, i) => { const at = Number(address) + i - start; if (at >= 0 && at < out.length) out[at] = byte; });
    return out;
  });
}

// Orders for stores that wait: thread `thread` runs `ahead` instructions, its store `index` reaches memory
// before the older ones, and then the other thread runs. One for each `ahead` from `from` to `to`.
export const sendEarly = ({thread = 0, index = 1, from = 2, to = 10, other = 1 - thread} = {}) => Array.from({length: to - from + 1}, (_, i) => ({
  name: `${'AB'[thread]} sends store ${index} early after ${from + i}`,
  order: [...Array(from + i).fill(thread), {drain: thread, index}, ...Array(80).fill(other)], turn: 1,
}));
