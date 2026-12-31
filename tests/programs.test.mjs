// SPDX-License-Identifier: MIT
// Runs every program of the course on the real runtime.
//   RISCV_RELEASE=DIR node --test tests/programs.test.mjs
// DIR is the output folder of runtime-riscv's tools/release/make.py. It is never part of
// this repository. Without DIR
// the tests are skipped, and say so. RESULTS=FILE also writes what each program did.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {COURSE, PROJECT_STEPS} from '../content/course.mjs';
import {CALLS, trial} from '../content/manuals.mjs';
import {solved} from '../src/answer.mjs';
import {REGISTER, advice, buildHint, runTrials, signed, valueOf, verdict, withFloats} from '../src/check.mjs';
import {buildHelp, endHelp, filesHelp} from '../src/messages.mjs';
import {program, split} from '../src/files.mjs';
import {ATTEMPTS} from './attempts.mjs';
import {open} from './runtime.mjs';
import {modelOf, record, summary as counted} from '../src/model.mjs';
import {size} from '../src/instructions.mjs';
import {runTurns, withStores} from '../src/threads.mjs';
import {pico} from '../src/pico.mjs';

const folder = process.env.RISCV_RELEASE;
const units = [...COURSE.chapters.flatMap(chapter => [...chapter.lessons.filter(unit => !unit.ready), chapter.task, chapter.practice, chapter.second].filter(Boolean)), ...PROJECT_STEPS, ...COURSE.playground.challenges];
const log = [];
const note = (id, kind, name, text) => log.push([id, kind, name.replace(/\s*\n\s*/g, ' / '), text].join('\t'));

// Every old text must be there, so an attempt cannot stop testing what it names.
const apply = (source, change) => change.reduce((text, [from, to]) => {
  assert.ok(text.includes(from), `not in the program: ${JSON.stringify(from)}`);
  return text.replace(from, () => to);
}, source);
const label = change => change.map(([from, to]) => `${from.trim()} -> ${to.trim() || '(nothing)'}`).join(' ; ');
const NAMES = ['t0', 't1', 't2', 't3', 't4', 't5', 'a0', 'a1', 'a2', 'a7'];
const registers = result => result.regs ? NAMES.filter(name => result.regs[REGISTER[name]] !== 0n)
  .map(name => `${name}=${signed(result.regs[REGISTER[name]])}`).join(' ') : 'registers not kept';
const summary = result => `${registers(result)} | out ${JSON.stringify(result.out)} | ${JSON.stringify(result.end)}`;

function matches(result, expected) {
  for (const [name, value] of Object.entries(expected.regs ?? {})) assert.equal(signed(result.regs[REGISTER[name]]), BigInt(value), name);
  // A register for fractions, as the page writes it.
  for (const [name, value] of Object.entries(expected.floats ?? {})) assert.equal(valueOf(withFloats(result).regs, name), value, name);
  // A crash: Linux ended the program with a signal, or the machine without Linux stopped at a fault.
  // A board that sleeps until the button is pressed has not ended: `end` is null.
  assert.equal(Boolean(result.end?.signal) || result.end?.fault !== undefined, Boolean(expected.crash), JSON.stringify(result.end));
  if (expected.out !== undefined) assert.equal(result.out, expected.out);
  // On the model of the Pico 2 a program ends at a loop that does nothing, and `end` says so with `idle`.
  if (expected.status !== undefined) { const {idle, ...end} = result.end; assert.deepEqual(end, {status: expected.status}); }
  // What the model of the Pico 2 shows of the board: {led: true, changes: 3}.
  for (const [name, value] of Object.entries(expected.board ?? {})) assert.equal(result.board?.[name], value, name);
}

async function stepped(engine, most = Infinity) {
  const lines = [];
  for (let state = await engine.step({restart: true}); ; state = await engine.step({})) {
    lines.push(state.ran);
    // On the model of the Pico 2, a core that only the button could wake ends the steps, as it waits for the learner.
    if (!state.live || state.asleep || lines.length >= most) return {lines, state};
    // A loop that goes on to the end of its memory takes some 15000 steps.
    assert.ok(lines.length < 20000, 'too many steps');
  }
}

// What the model processor counts for the program that was built last, as the page does it.
async function modelled(engine, build, source, model) {
  const {ran, next, cut} = await record((name, data = {}) => engine[name](data), build, source);
  return counted(modelOf(ran, next, model), cut);
}

async function check(engine, fix, source, rules, machine) {
  const build = await engine.build(program(source, machine)), files = split(source);
  if (!build.ok) return {pass: false, phase: 'build', text: buildHint(fix, source, build) ?? (files ? filesHelp(files, build) : buildHelp(source, build)).text,
    words: `does not build: ${build.messages[0]?.text ?? build.out.trim().split('\n')[0]}`};
  const results = await runTrials((name, data) => engine[name](data), fix), model = fix.expect.model && results[0].end.status === 0 ? await modelled(engine, build, source, rules) : undefined;
  return {...verdict(fix, source, results, model, size(build.code)), first: results[0], model, size: size(build.code)};
}

// 23.1 has no check of its own: its page builds the file for the board. That program lights the LED and stays in its loop.
test('the file that the board\u2019s first lesson builds lights the LED', {skip: folder ? false : 'RISCV_RELEASE is not set, so no program ran'}, async () => {
  const real = await open(folder), board = pico().over((name, data) => real[name](data));
  for (const unit of COURSE.chapters.flatMap(chapter => chapter.lessons.filter(item => item.ready))) {
    const build = await board('build', program(unit.program, 'pico2'));
    assert.ok(build.ok && build.image, build.out);
    const ran = await board('run', {});
    assert.deepEqual([ran.board.led, ran.end.idle], [true, true], unit.key);
  }
});

test('every program on the real runtime', {skip: folder ? false : 'RISCV_RELEASE is not set, so no program ran'}, async t => {
  // The presses of the button that Run makes on a page of chapter 23, for the page that is tested.
  let presses = null;
  const real = await open(folder), board = pico({presses: () => presses}).over((name, data) => real[name](data));
  // A program for the Pico 2 is built by the runtime and runs on the page's model of the board, as on the page.
  const onBoard = Object.fromEntries(['build', 'run', 'step', 'trials', 'read'].map(name => [name, data => board(name, data)]));
  // RISCV_ONLY=word runs only the pages whose key holds that word, to check a chapter quickly.
  for (const unit of units.filter(({key}) => !process.env.RISCV_ONLY || key.includes(process.env.RISCV_ONLY))) {
    const engine = unit.machine === 'pico2' ? onBoard : real;
    presses = unit.board?.presses ?? null;
    const known = ATTEMPTS[unit.key];
    assert.ok(known, `${unit.key} has no attempts`);
    if (unit.program) {
      const examples = [{name: 'as given', change: [], ...known.example}, ...known.tries.map(item => ({name: `Try it: ${label(item.change)}`, ...item}))];
      for (const item of examples) await t.test(`${unit.key} example, ${item.name}`, async () => {
        const build = await engine.build(program(apply(unit.program, item.change), unit.machine));
        // A lesson may ask whether its program builds at all. Then the example names the stage that stops.
        if (item.build) { assert.equal(build.stage, item.build, build.out); note(unit.key, 'example', item.name, `does not build: ${build.messages[0]?.text}`); return; }
        assert.ok(build.ok, build.out);
        assert.deepEqual(build.messages, [], 'no warnings');
        // A lesson of threads: Run's order, as the page runs it. `threads` holds registers of each thread at the end,
        // and `memory` the numbers of 8 bytes at labels, read before the program ended.
        if (unit.threads) {
          const ask = (name, data) => engine[name](data), labels = Object.keys(item.memory ?? {}).map(name => build.labels.find(label => label.name === name));
          const read = async () => Promise.all(labels.map(async ({address, size}) => (await engine.read({address, length: size})).bytes));
          const {state, bytes, ending} = await runTurns(ask, build.code, unit.threads, {to: Boolean(unit.runTo), read, labels: build.labels});
          const numbers = list => list.map(held => [...new BigInt64Array(held.slice().buffer)].map(Number));
          const memory = numbers(state.live ? await read() : withStores(labels, bytes, ending));
          assert.equal(Boolean(state.live), Boolean(unit.runTo), 'the program ended');
          if (!state.live) assert.deepEqual(state.end, {status: item.status ?? 0});
          for (const [i, regs] of (item.threads ?? []).entries()) for (const [name, value] of Object.entries(regs)) assert.equal(signed(state.threads[i].regs[REGISTER[name]]), BigInt(value), `${name} of thread ${i}`);
          assert.deepEqual(Object.fromEntries(labels.map(({name}, i) => [name, memory[i]])), item.memory ?? {});
          note(unit.key, 'example', item.name, `memory ${JSON.stringify(memory)}`);
          return;
        }
        // A program that never ends, as a lesson about a handler can show: Run meets the time limit, and Step goes on.
        // The page knows which examples never end, so that going through one can be done.
        if (item.name === 'as given') assert.equal(Boolean(item.endless), Boolean(unit.endless), 'endless as the lesson says');
        if (item.endless) {
          const {end} = await engine.run({limit: 500});
          assert.ok(end.timeout || end.running, JSON.stringify(end));
          const {lines, state} = await stepped(engine, 200);
          // On the model of the Pico 2, core 0 may come to sleep for ever while core 1 runs on.
          assert.ok(lines.length === 200 || state.asleep, `${lines.length} lines`);
          note(unit.key, 'example', item.name, `never ends | lines stepped ${lines.slice(0, 40).join(' ')}`);
          return;
        }
        const ran = await engine.run({});
        matches(ran, item);
        const {lines, state} = await stepped(engine);
        const model = item.model ? await modelled(engine, build, apply(unit.program, item.change), unit.model, unit.machine) : undefined;
        matches(state, item);
        if (item.lines) assert.deepEqual(lines, item.lines);
        if (item.first) assert.equal(lines[0], item.first);
        if (item.never) assert.ok(!lines.includes(item.never));
        // A lesson about the model processor: what the model counts for this program.
        if (item.model) assert.deepEqual(Object.fromEntries(Object.keys(item.model).map(name => [name, model[name]])), item.model);
        note(unit.key, 'example', item.name, `${summary(ran)} | lines stepped ${lines.join(' ')}`);
      });
    }
    await t.test(`${unit.key} program to mend, as given`, async () => {
      const {fault} = known, result = await check(engine, unit.fix, unit.fix.program, unit.model, unit.machine);
      assert.equal(result.pass, false);
      if (fault.phase) assert.equal(result.phase, fault.phase);
      else {
        assert.equal(result.phase === 'build', Boolean(fault.build));
        assert.equal(result.phase === 'crash', Boolean(fault.crash));
      }
      if (result.first) matches(result.first, fault);
      if (fault.help) {
        await engine.build(program(unit.fix.program, unit.machine));
        const {text} = endHelp(await engine.run({}), unit.fix.program, unit.machine);
        assert.ok(text.includes(fault.help), text);
      }
      assert.ok(result.text.includes(fault.hint), result.text);
      note(unit.key, 'fault', 'as given', `${result.first ? summary(result.first) : result.words} | ${result.phase}: ${result.text}`);
    });
    // One line of a program that the lesson shows, copied over a line of the program to mend, must not
    // mend it. Nor may a number that step 3 names. That needs no thought. What step 3 shows is the
    // example, the example with each change of "Try it", and lines to add.
    if (unit.program) await t.test(`${unit.key}: nothing copied from the lesson mends it`, async () => {
      const code = source => source.split('\n').filter(line => /^\s+[a-z]/.test(line)), own = [...new Set(code(unit.fix.program))];
      const shown = [unit.program, ...known.tries.map(({change}) => apply(unit.program, change)), ...[...unit.why, ...unit.tries].map(item => item.code ?? '')];
      const lines = [...new Set(shown.flatMap(code))].filter(line => !own.includes(line));
      const NUMBER = /~?-?\b(?:0x[0-9a-f]+|\d+)\b/g, named = [...new Set(JSON.stringify([unit.why, unit.tries, unit.takeaway]).replace(/\blines? \d+|\{[a-z-]+\}/gi, '').match(NUMBER) ?? [])];
      for (const old of own) {
        const last = /~?-?\b(?:0x[0-9a-f]+|\d+)$/.exec(old);
        for (const line of [...lines, ...(last && !/^\s+li a[07]/.test(old) ? named.map(number => old.slice(0, last.index) + number) : [])]) {
          if (line === old) continue;
          const result = await check(engine, unit.fix, unit.fix.program.replace(old, () => line), unit.model, unit.machine);
          assert.equal(result.pass, false, `"${line.trim()}" in place of "${old.trim()}"`);
        }
      }
    });
    await t.test(`${unit.key}: the answer that the page shows is right`, async () => {
      const result = await check(engine, unit.fix, solved(unit.fix), unit.model, unit.machine);
      assert.ok(result.pass, `${result.phase}: ${result.text} ${result.words ?? ''}`);
    });
    for (const change of known.right) await t.test(`${unit.key} right: ${label(change)}`, async () => {
      const result = await check(engine, unit.fix, apply(unit.fix.program, change), unit.model, unit.machine);
      assert.ok(result.pass, `${result.phase}: ${result.text} ${result.words ?? ''}`);
      const [, words] = known.passes?.find(([same]) => same === change) ?? [];
      if (words) assert.ok(result.text.includes(words), result.text); else assert.equal(result.text, unit.fix.pass);
      note(unit.key, 'right', label(change), `${summary(result.first)} | pass`);
    });
    for (const [change, words, plainly] of known.wrong) await t.test(`${unit.key} wrong: ${label(change)}`, async () => {
      const result = await check(engine, unit.fix, apply(unit.fix.program, change), unit.model, unit.machine);
      assert.equal(result.pass, false, 'it passed');
      assert.ok(result.text.includes(words), `${result.phase}: ${result.text}`);
      // In a project the general text speaks of the first run. When that run is right, the text would be false.
      if (unit.fix.whole && result.phase === 'again') assert.notEqual(result.text, unit.fix.general);
      // The same kind of mistake again gets the plainer words, where the hint has them.
      const told = new Set();
      assert.equal(advice(told, result), result.text);
      const again = advice(told, result);
      assert.equal(again !== result.text, Boolean(plainly), 'the second hint');
      if (plainly) assert.ok(again.includes(plainly), again);
      note(unit.key, 'wrong', label(change), `${result.first ? summary(result.first) : result.words} | ${result.phase}: ${result.text}`);
    });
  }
  const engine = real;
  for (const call of CALLS) await t.test(`Manuals: ${call.id} does what its entry says`, async () => {
    const build = await engine.build({source: trial(call), ...(call.machine && {machine: call.machine})});
    assert.ok(build.ok, build.out);
    assert.deepEqual(build.messages, [], 'no warnings');
    matches(await engine.run({}), {regs: call.gives, out: call.out ?? '', status: 0});
  });
  // A handler that stores before it moves `sp` down faults on its own first line. That fault would only come back
  // there, so the machine stops, and the words after Run say so: `mtvec` does name a handler.
  await t.test('a fault on the first line of a handler says that it is the handler\u2019s first line', async () => {
    const lesson = units.find(({key}) => key === 'interrupts/save-registers');
    const source = lesson.fix.program.replace('handler:\n', 'handler:\n    sd t2, 0(sp)\n');
    await engine.build(program(source, 'bare'));
    const {line, text} = endHelp(await engine.run({}), '', 'bare');
    assert.equal(lesson.fix.program.split('\n').indexOf('handler:') + 1, line);
    assert.match(text, /^This line stores to address 0x80100000, where there is no memory and no device\. It is the handler\u2019s first line, so the fault would only come back to it\. So the machine stopped\.$/);
  });
  // A handler that loses `a0` makes the beat go wrong, and traps on traps grow the stack down over the code.
  // The line that a store wrote over cannot run: the words say that the stack did it, not that the line is wrong.
  await t.test('a stack that grew over the program says so', async () => {
    const unit = units.find(({key}) => key === 'interrupts/results-on-a-beat');
    const source = solved(unit.fix).replace('    sd a0, 8(sp)\n', '').replace('    ld a0, 8(sp)\n', '');
    await engine.build(program(source, 'bare'));
    const ran = await engine.run({}), {text} = endHelp(ran, '', 'bare');
    assert.equal(ran.crash.cause, 2);
    assert.match(text, /^This line is no longer an instruction\. The stack grew down into the program, and a store on it wrote over this line\. Now `sp` holds 0x8000[0-9a-f]{4}, below this line\./);
  });
  if (process.env.RESULTS) fs.writeFileSync(process.env.RESULTS, `lesson\tkind\tprogram\tresult\n${log.join('\n')}\n`);
});
