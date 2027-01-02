// SPDX-License-Identifier: MIT
// Decides whether a program does what its goal asks. It reads results, never the
// text of the program, except to choose a hint. No page code, so tests can use it.
//
// The page runs the program as written, and then again with something changed:
//   start    every register but sp starts with another number. This finds a program
//            that works only because a register happened to hold 0;
//   again    the first time a register holds a number, the page puts another there, as
//            the lesson says. This finds an answer that was typed in, or worked out
//            from the wrong register.
// For a program with numbers in memory, the page can also put other numbers there before the
// program starts, or put the whole program at another address. `expect.memory` says what should
// be there when the program ends: {name: [number, ...]}, or a text, or numbers of another size.
// Where the changed register must also end with the new number, a second run changes
// the first register that gets the number, whichever it is. So a program may make a
// number in one register and copy it to another. Either run may show that it is right.
import {fraction} from './fractions.mjs';
import {ORDERS, setUp} from './threads.mjs';

export const REGISTER = {zero: 0, ra: 1, sp: 2, gp: 3, tp: 4, t0: 5, t1: 6, t2: 7, s0: 8, s1: 9,
  ...Object.fromEntries(Array.from({length: 8}, (_, n) => ['a' + n, 10 + n])),
  ...Object.fromEntries(Array.from({length: 10}, (_, n) => ['s' + (n + 2), 18 + n])),
  t3: 28, t4: 29, t5: 30, t6: 31, ...Object.fromEntries(Array.from({length: 32}, (_, n) => ['x' + n, n])),
  // The registers for fractions come after the 32 others, as in withFloats().
  ...Object.fromEntries(Array.from({length: 8}, (_, n) => ['ft' + n, 32 + n])), fs0: 40, fs1: 41,
  ...Object.fromEntries(Array.from({length: 8}, (_, n) => ['fa' + n, 42 + n])),
  ...Object.fromEntries(Array.from({length: 10}, (_, n) => ['fs' + (n + 2), 50 + n])),
  ...Object.fromEntries(Array.from({length: 4}, (_, n) => ['ft' + (n + 8), 60 + n])),
  ...Object.fromEntries(Array.from({length: 32}, (_, n) => ['f' + n, 32 + n]))};
// Whether a name is a register for fractions.
export const isFloat = name => REGISTER[name] >= 32;
// A state of the runtime with the registers for fractions after the others, so that REGISTER finds them.
export const withFloats = state => state?.regs?.length === 32 && state.fregs ? {...state, regs: [...state.regs, ...state.fregs]} : state;
// What a register holds, as the page writes it.
export const valueOf = (regs, name) => isFloat(name) ? fraction(regs[REGISTER[name]] ?? 0n) : String(signed(regs[REGISTER[name]] ?? 0n));

export const signed = value => BigInt.asIntN(64, value);
export const shown = out => out.replace(/\n$/, '');
// The line `#file NAME` above each file of a program stays, so that a hint can name a file.
const code = source => source.split('\n').map(line => line.startsWith('#file ') ? line : line.replace(/#.*/, '')).join('\n');
// A register that should hold the changed number at the end may get it from another one, so
// the page also changes the number wherever it is first seen. If the number should move
// somewhere else, only its own register counts: two numbers typed the other way round
// would pass if any register did.
const copies = again => Boolean(again.register) && String(again.expect[again.register]) === String(again.to);

// What a lesson says about memory, as bytes: a list of numbers has 8 bytes for each, {words: [...]} has 4,
// {halves: [...]} has 2, {bytes: [...]} has 1, and a text has a byte for each letter and a 0 at the end.
// Numbers with a fraction are {doubles: [...]} of 8 bytes each, or {floats: [...]} of 4, and with `within` a number
// that is that near counts as the same, so that another right order of the same calculation passes.
const inMemory = what => typeof what === 'string' ? new TextEncoder().encode(what + '\0') : what.bytes ? new Uint8Array(what.bytes) :
  new Uint8Array((what.words ? new Int32Array(what.words) : what.halves ? new Int16Array(what.halves) : what.doubles ? new Float64Array(what.doubles)
    : what.floats ? new Float32Array(what.floats) : new BigInt64Array(what.map(BigInt))).buffer);

// What to ask the runtime for, in the order that verdict() reads it. The limit counts
// instructions, so an endless program ends at once, on a slow phone too.
// A program of threads (threads.mjs) runs each time with its threads, and then again in other orders.
export function trials(fix) {
  const base = fix.threads ? {threads: setUp(fix.threads), stores: fix.threads.stores ?? 'memory'} : {};
  // On the model of the Pico 2 a trial can hold the button down at some cycles and let it go at others. `settle` is how
  // long the page watches after the last change.
  const button = (fix.button || fix.buttonPin) && {...(fix.button && {button: fix.button}), ...(fix.settle && {settle: fix.settle}), ...(fix.buttonPin && {buttonPin: fix.buttonPin})};
  const list = [{...base, ...button}, {...base, start: 1000, ...button}], memory = Object.keys(fix.expect.memory ?? {}).map(label => ({label, length: Math.max(...[fix, ...fix.again ?? []].map(({expect}) => inMemory(expect.memory[label]).length))}));
  for (const again of fix.again ?? []) {
    const {register, from, to, set, address} = again;
    // On the model of the Pico 2, `held` starts the board with IO_BANK0 and PADS_BANK0 held in reset, as after the power comes on.
    if (!register) { list.push({...base, ...button, ...(again.button && {button: again.button}), ...(set && {set: Object.entries(set).map(([label, numbers]) => ({label, bytes: inMemory(numbers)}))}), ...(address && {address}), ...(again.held && {held: true})}); continue; }
    const change = {register, from, to};
    // Twice, for a program that puts the number there twice. Each change is made once. The button stays as the page has it.
    list.push({changes: [change, change], ...button});
    if (copies(again)) list.push({changes: [{from, to}], ...button});
  }
  if (fix.threads) for (const {order, turn} of [...ORDERS, ...fix.orders ?? []]) list.push({...base, ...(order && {order}), turn});
  return {trials: list, maxSteps: fix.maxSteps ?? 20000, ...(memory.length && {memory})};
}

// Runs the trials of a fix with `ask('trials', ...)`. A program of threads runs in every order only once its other
// trials have ended in time: a program that waits for something, such as a read, would make each order wait too.
// The results are in the order of trials(), and an order that did not run counts as the first run.
export async function runTrials(ask, fix) {
  const all = trials(fix), orders = fix.threads ? ORDERS.length + (fix.orders?.length ?? 0) : 0, cut = all.trials.length - orders;
  if (!orders) return ask('trials', all);
  const first = await ask('trials', {...all, trials: all.trials.slice(0, cut)});
  // A stopped check ends here: verdict() says so.
  if (first.some(result => result.end.stopped)) return first;
  if (first.some(result => result.end.timeout || result.end.steps)) return [...first, ...Array(orders).fill(first[0])];
  return [...first, ...await ask('trials', {...all, trials: all.trials.slice(cut)})];
}

// A register may also be {atLeast, atMost}, as a time that the board measured is (the project of Part 7).
const holds = (value, should) => typeof should === 'object' ? !(should.atLeast > value) && !(should.atMost < value) : value === BigInt(should);
const wrongIn = (result, expect) => Object.keys(expect).filter(name => name in REGISTER)
  .filter(name => !result.regs || !holds(signed(result.regs[REGISTER[name]]), expect[name]));
// The names in `expect.memory` whose numbers are not as they should be. The reply has them in the order
// in which trials() asked, which is the order of `all`.
// What stands after a short text does not count.
const near = (item, what) => {
  const size = what.doubles ? 8 : 4, list = what.doubles ?? what.floats, view = new DataView(item.bytes.buffer, item.bytes.byteOffset, item.bytes.length);
  return list.every((number, i) => Math.abs((size === 8 ? view.getFloat64(i * 8, true) : view.getFloat32(i * 4, true)) - number) <= what.within);
};
const same = (item, what) => { const should = inMemory(what); return item?.bytes?.length >= should.length && (what.within !== undefined ? near(item, what) : should.every((byte, i) => byte === item.bytes[i])); };
const misplaced = (result, expect, all) => Object.keys(all.memory ?? {}).filter((name, i) => !same(result.memory?.[i], expect.memory[name]));
// What the model of the Pico 2 says of the board, against `expect.board`: {led: true}, {changes: {atLeast: 4}} and the like.
// The names that are not as they should be.
const fits = (value, should) => typeof should === 'object' && should !== null ? !(should.atLeast > value) && !(should.atMost < value) && value !== null : value === should;
export const boardWrong = (result, expect) => Object.entries(expect.board ?? {}).filter(([name, should]) => !fits(result.board?.[name] ?? null, should)).map(([name]) => name);
// A program for a board may run for ever, as a blinking light does: `expect.forever`. It then counts as right while it runs.
const ended = (result, all) => all.forever ? Boolean(result.end.steps) : result.end.status === 0;
const good = (result, expect, all) => Boolean(result.regs) && ended(result, all) && !wrongIn(result, expect).length && !misplaced(result, expect, all).length
  && !boardWrong(result, {board: {...all.board, ...expect.board}}).length && (expect.out === undefined || shown(result.out) === expect.out);

const USUAL = {
  endless: 'The program did not end. Its last three lines should end the program. Put those three lines back as they were, and look for a line that sends the program round for ever.',
  crash: 'The program did not end as it should. Its last three lines end the program. Put those three lines back as they were.',
  status: 'The last three lines end the program, and one of those lines has changed. Put all three lines back as they were.',
  size: 'The program is right, but its instructions take more bytes than the goal allows. The table of instructions shows how many bytes each line takes.',
  steps: 'The program is right, but it runs more instructions than the goal allows. Let one instruction do the work of several.',
  turns: 'Your program is right when the threads take turns in one order, but not in another. Look for a place where the other thread can come between two of your lines.',
  ended: 'The program should go on for ever, as a board does, but it came to a loop that does nothing. Which jump goes back to the start of the work?',
  start: 'Nearly. Your program works only if a register holds 0 before you put anything in it. On another computer that register may hold another number.',
};

function hint(fix, phase, facts) {
  const {source = '', message = '', out = '', result, wrong = [], fails = [], model, size} = facts;
  const found = (fix.hints ?? []).find(item => item.phase === phase
    && (!item.message || new RegExp(item.message).test(message))
    && (!item.source || new RegExp(item.source).test(code(source)))
    && (item.out === undefined || new RegExp(item.out).test(out))
    && Object.entries(item.regs ?? {}).every(([name, value]) => result?.regs && signed(result.regs[REGISTER[name]]) === BigInt(value))
    && Object.entries(item.holds ?? {}).every(([name, numbers]) => same(result?.memory?.[Object.keys(fix.expect.memory).indexOf(name)], numbers))
    && (!item.wrong || item.wrong.some(name => wrong.includes(name)))
    && (!item.fails || [...item.fails].sort().join() === [...fails].sort().join())
    && Object.entries(item.model ?? {}).every(([name, value]) => model?.[name] === value)
    && Object.entries(item.board ?? {}).every(([name, value]) => fits(result?.board?.[name] ?? null, value))
    && (item.size === undefined || item.size === size));
  return found;
}

// A hint for a program that was not built, or undefined. The assembler's own words
// still show, with the page's plain words for them.
export const buildHint = (fix, source, build) =>
  hint(fix, 'build', {source, message: build.messages.map(item => item.text).join('\n') + '\n' + build.out})?.text;

// What to say about an outcome of verdict(). A hint may have two texts: `text` points to the place, and
// `more` says plainly what to do there. The second one is for a learner who has been pointed to that place
// before. `told` is a Set that the page keeps. Hints that share the same `more` point to the same place.
export function advice(told, {text, more}) {
  if (!more) return text;
  if (told.has(more)) return more;
  told.add(more);
  return text;
}

// What the model processor (model.mjs) counted, against `expect.model`: {cycles: {atMost: 20}} and the like.
// The names that are over their limit.
export const overModel = (expect, model) => Object.entries(expect ?? {}).filter(([name, {atMost}]) => !(model?.[name] <= atMost)).map(([name]) => name);

// The bytes that the instructions take (instructions.mjs), against `expect.size`: {atMost: 34}. True when too many.
export const overSize = (expect, size) => expect !== undefined && !(size <= expect.atMost);

// Returns {pass, phase, text}. `usual` is true when the text is not the lesson's own. `more` is the plainer
// text of a hint that has two. `output` is what Output should show, when the text is about that in general.
// `model` is what the model processor counted for the first run, for a program whose goal names cycles.
// `size` is the bytes that the instructions of the build take, for a program whose goal names its size.
export function verdict(fix, source, results, model, size) {
  const [first, start, ...rest] = results;
  const fail = (phase, facts = {}) => {
    const own = hint(fix, phase, {source, result: first, ...facts});
    return {pass: false, phase, text: own?.text ?? USUAL[phase] ?? fix.general, usual: !own, more: own?.more,
      output: phase === 'output' && !own ? fix.expect.out : undefined};
  };
  // A Stop may end any trial, and the trials after it are then missing.
  if (results.length < trials(fix).trials.length || results.some(result => !result || result.end?.stopped)) return {pass: false, phase: 'stopped', text: 'The check was stopped.', usual: true};
  // What a project does not allow: the instruction that the learner builds there.
  for (const rule of [fix.without ?? []].flat()) if (new RegExp(rule.source, 'm').test(code(source))) return {pass: false, phase: 'without', text: rule.text};
  if ((first.end.steps || first.end.timeout) && !fix.expect.forever) return fail('endless');
  if (!first.regs || first.end.signal) return fail('crash');
  if (!ended(first, fix.expect)) return fail(fix.expect.forever ? 'ended' : 'status');
  if (fix.expect.out !== undefined && shown(first.out) !== fix.expect.out) return fail('output', {out: shown(first.out)});
  const wrong = wrongIn(first, fix.expect);
  if (wrong.length) return fail('registers', {wrong});
  const places = misplaced(first, fix.expect, fix.expect);
  if (places.length) return fail('memory', {wrong: places});
  const off = boardWrong(first, fix.expect);
  if (off.length) return fail('board', {wrong: off});
  if (!good(start, fix.expect, fix.expect)) return fail('start');
  const fails = [];
  for (const again of fix.again ?? []) {
    const runs = [rest.shift()];
    if (copies(again)) runs.push(rest.shift());
    // A run in which the page could not change the number proves nothing.
    if (!runs.some(result => (result.changed > 0 || !again.register && !again.set) && good(result, again.expect, fix.expect))) fails.push(again.name);
  }
  if (fails.length) return fail('again', {fails});
  // A program of threads must be right in every order of turns.
  if (fix.threads) {
    const turns = [...ORDERS, ...fix.orders ?? []].filter((order, i) => !good(rest[i], fix.expect, fix.expect)).map(({name}) => name);
    if (turns.length) return fail('turns', {fails: turns});
  }
  // What a model in the page cannot show, such as the fence that a real processor needs: a pattern that a right
  // program must have, and what to say when it does not.
  const missing = (fix.needs ?? []).find(rule => !new RegExp(rule.source, 'm').test(code(source)));
  if (missing) return {pass: false, phase: 'needs', text: missing.text};
  // Only a program that is right can be too large.
  if (overSize(fix.expect.size, size)) return fail('size', {size});
  // Only a program that is right can be too slow.
  const over = overModel(fix.expect.model, model);
  if (over.length) return fail('model', {wrong: over, model});
  // A goal on the number of instructions that ran, for the numbers as given: {steps: {atMost: 40}}.
  if (fix.expect.steps && !(first.steps <= fix.expect.steps.atMost)) return fail('steps');
  // Some right answers need another word than `pass`.
  return {pass: true, phase: 'pass', text: hint(fix, 'pass', {source})?.text ?? fix.pass};
}
