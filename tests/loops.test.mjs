// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {COURSE} from '../content/course.mjs';
import {follow, jumpsBack, loopsOf} from '../src/loops.mjs';
import {open} from './runtime.mjs';
import {program as joined} from '../src/files.mjs';

const {program, fix} = COURSE.chapters.flatMap(chapter => chapter.lessons).find(lesson => lesson.id === 'loop');
const folder = process.env.RISCV_RELEASE, real = {skip: folder ? false : 'RISCV_RELEASE is not set, so no program ran'};

test('a line that jumps back is found before the build', () => {
  for (const source of [program, fix.program, '1: j 1b', 'here: beq t0, x0, here # again', 'a:\n jal x0, a', 'a:\n nop\n bnez t0, a', 'nop\n bnez t0, .-4', 'a: nop; j a', 'a:\n tail a', 'j .']) assert.ok(jumpsBack(source), source);
  for (const source of ['', 'j done\ndone:', '# loop:\n', 'loop:\n # j loop\n nop', 'f:\n jal ra, f', 'f:\n call f', 'beq t0, t1, 1f\n1:', 'j .+8', 'back:\n li t0, 1']) assert.ok(!jumpsBack(source), source);
  for (const chapter of COURSE.chapters) for (const lesson of chapter.lessons) if (!['loop', 'walk', 'text-end', 'room', 'past-end', 'jump-cost', 'guess-back', 'remember', 'data-branch', 'neighbours', 'rows-columns', 'same-lines', 'two-places', 'any-length', 'use-vl', 'read-clock', 'timer-interrupt', 'next-tick', 'save-registers', 'retry', 'lock', 'get-ready', 'program-lives', 'chip-parts', 'out-of-reset', 'pin-function', 'pad-iso', 'output-on', 'set-clear-flip', 'blinking', 'follow-button', 'board-timer'].includes(lesson.id)) assert.ok(!jumpsBack(lesson.program), lesson.id);
});

test('the rounds of a loop, on the real runtime', real, async () => {
  const engine = await open(folder);
  const rounds = async source => {
    const build = await engine.build({source}), run = follow(build.code, ({regs}) => [regs[5], regs[6], regs[7]].map(String)), all = [];
    assert.ok(build.ok, build.out);
    for (let state = await engine.step({restart: true}), first = true; ; state = await engine.step({}), first = false) {
      if (first) run.start(state);
      const begun = run.step(state);
      if (begun) all.push([begun.line, begun.count, ...begun.rows.at(-1).values].join(' '));
      if (!state.live) return {all, last: run.shown, loop: run.loop, loops: loopsOf(build.code)};
    }
  };
  const {all, loop} = await rounds(program);
  assert.deepEqual(all, ['9 1 3 1 0', '9 2 3 2 1', '9 3 3 3 3', '9 4 3 4 6']);
  assert.equal(loop, undefined, 'it has left the loop');
  const long = await rounds(program.replace('li t0, 3', 'li t0, 100'));
  assert.deepEqual([long.last.count, long.last.rows.map(row => row.number)], [101, [97, 98, 99, 100, 101]]);
  // A loop in a loop, with a call out of it. The inner one begins again at 1.
  const nested = await rounds('.globl _start\n_start:\n li t0, 0\nouter:\n li t1, 0\ninner:\n call work\n addi t1, t1, 1\n li t2, 2\n blt t1, t2, inner\n addi t0, t0, 1\n blt t0, t2, outer\n li a0, 0\n li a7, 93\n ecall\nwork:\n ret\n');
  assert.deepEqual(nested.loops.map(({line, uses}) => [line, uses]), [[5, null], [7, null]], 'a call may use any register');
  assert.deepEqual(nested.all.map(text => text.split(' ').slice(0, 2).join(' ')), ['5 1', '7 1', '7 2', '5 2', '7 1', '7 2']);
  const order = async source => (await rounds(`.globl _start\n_start:\n${source}`)).all.map(text => text.split(' ').slice(0, 2).join(':')).join(' '), END = ' li a0, 0\n li a7, 93\n ecall\n';
  // The inner loop branches straight back to the first line of the outer one.
  assert.equal(await order(` li t0, 3\nouter:\n beqz t0, done\n addi t0, t0, -1\n li t1, 0\n li t2, 2\ninner:\n bge t1, t2, outer\n addi t1, t1, 1\n j inner\ndone:\n${END}`),
    '5:1 10:1 10:2 10:3 5:2 10:1 10:2 10:3 5:3 10:1 10:2 10:3 5:4');
  // A part of the loop stands after the end of the program. The end itself is not in the loop.
  const apart = `.globl _start\n_start:\n li t0, 4\nloop:\n beqz t0, done\n andi t1, t0, 1\n beqz t1, even\nnext:\n addi t0, t0, -1\n j loop\ndone:\n${END}even:\n addi t2, t2, 10\n j next\n`;
  const {loops: [one, ...others], last} = await rounds(apart);
  assert.deepEqual([one.holds.size, [...one.uses].sort(), others.length, last.count], [7, ['t0', 't1', 't2'], 0, 5]);
  // It comes in at the test, in the middle, and does so again in each round of the outer loop.
  assert.equal(await order(` li t0, 2\nouter:\n li t1, 0\n j test\nloop:\n addi t1, t1, 1\ntest:\n li t2, 2\n blt t1, t2, loop\n addi t0, t0, -1\n bnez t0, outer\n${END}`),
    '5:1 10:1 10:2 10:3 5:2 10:1 10:2 10:3');
  // `tail` is a jump that is built as two instructions.
  assert.equal(await order(` li t0, 3\na:\n addi t0, t0, -1\n beqz t0, b\n tail a\nb:\n${END}`), '5:1 5:2 5:3');
  // The first round begins with the program, before its first instruction has run.
  assert.deepEqual((await rounds(`.globl _start\n_start:\n addi t0, t0, 1\n li t1, 3\n blt t0, t1, _start\n${END}`)).last.rows.map(({number, values}) => [number, ...values].join(' ')), ['1 0 0 0', '2 1 3 0', '3 2 3 0']);
  // A part stands before the line where the loop begins.
  assert.equal(await order(` li t0, 3\n j first\npart:\n addi t1, t1, 1\n j next\nfirst:\n andi t2, t0, 1\n beqz t2, part\nnext:\n addi t0, t0, -1\n bnez t0, first\n${END}`), '9:1 9:2 9:3');
  assert.deepEqual((await rounds('.globl _start\n_start:\n li a0, 0\n li a7, 93\n ecall\n')).all, []);
});

test('an interrupt leaves a loop for a while, and the same round goes on after mret', real, async () => {
  const engine = await open(folder), lesson = COURSE.chapters.flatMap(chapter => chapter.lessons).find(({id}) => id === 'save-registers');
  const build = await engine.build(joined(lesson.program, 'bare')), run = follow(build.code, () => []), counts = [];
  assert.ok(build.ok, build.out);
  let trapped = false, inside = 0;
  for (let state = await engine.step({restart: true}), first = true; state.live; state = await engine.step({}), first = false) {
    if (first) run.start(state);
    const begun = run.step(state);
    if (begun) counts.push(begun.count);
    if (state.trap) trapped = true;
    // In the handler the program is still in the loop, as it is in a call.
    if (trapped && run.loop) inside += 1;
  }
  assert.ok(trapped, 'the timer interrupted the loop');
  assert.ok(inside > 3, 'the loop went on through the handler');
  // The rounds count on after the handler, and the loop ends in the round where the handler came.
  assert.deepEqual(counts, counts.map((_, i) => i + 1));
});
