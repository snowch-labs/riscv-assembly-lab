// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {COURSE} from '../content/course.mjs';
import {follow, jumpsBack, loopsOf} from '../src/loops.mjs';
import {open} from './runtime.mjs';

const {program, fix} = COURSE.chapters.flatMap(chapter => chapter.lessons).find(lesson => lesson.id === 'loop');
const folder = process.env.RISCV_RELEASE, real = {skip: folder ? false : 'RISCV_RELEASE is not set, so no program ran'};

test('a line that jumps back is found before the build', () => {
  for (const source of [program, fix.program, '1: j 1b', 'here: beq t0, x0, here # again', 'a:\n jal x0, a', 'a:\n nop\n bnez t0, a']) assert.ok(jumpsBack(source), source);
  for (const source of ['', 'j done\ndone:', '# loop:\n', 'loop:\n # j loop\n nop', 'f:\n jal ra, f', 'f:\n call f', 'beq t0, t1, 1f\n1:', 'back:\n li t0, 1']) assert.ok(!jumpsBack(source), source);
  for (const chapter of COURSE.chapters) for (const lesson of chapter.lessons) if (lesson.id !== 'loop') assert.ok(!jumpsBack(lesson.program), lesson.id);
});

test('the rounds of a loop, on the real runtime', real, async () => {
  const engine = await open(folder);
  const rounds = async source => {
    const build = await engine.build({source}), run = follow(build.code, ({regs}) => [regs[5], regs[6], regs[7]].map(String)), all = [];
    assert.ok(build.ok, build.out);
    for (let state = await engine.step({restart: true}); ; state = await engine.step({})) {
      if (run.step(state)) all.push([run.round.line, run.round.number, ...run.round.rows.at(-1).values].join(' '));
      if (!state.live) return {all, last: run.round, loop: run.loop, loops: loopsOf(build.code)};
    }
  };
  const {all, loop} = await rounds(program);
  assert.deepEqual(all, ['9 1 3 1 0', '9 2 3 2 1', '9 3 3 3 3', '9 4 3 4 6']);
  assert.equal(loop, undefined, 'it has left the loop');
  const long = await rounds(program.replace('li t0, 3', 'li t0, 100'));
  assert.deepEqual([long.last.number, long.last.rows.map(row => row.number)], [101, [97, 98, 99, 100, 101]]);
  // A loop in a loop, with a call out of it. The inner one begins again at 1.
  const nested = await rounds('.globl _start\n_start:\n li t0, 0\nouter:\n li t1, 0\ninner:\n call work\n addi t1, t1, 1\n li t2, 2\n blt t1, t2, inner\n addi t0, t0, 1\n blt t0, t2, outer\n li a0, 0\n li a7, 93\n ecall\nwork:\n ret\n');
  assert.equal(nested.loops.length, 2);
  assert.deepEqual(nested.all.map(text => text.split(' ').slice(0, 2).join(' ')), ['5 1', '7 1', '7 2', '5 2', '7 1', '7 2']);
  assert.deepEqual((await rounds('.globl _start\n_start:\n li a0, 0\n li a7, 93\n ecall\n')).all, []);
});
