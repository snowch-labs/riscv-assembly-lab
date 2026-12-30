// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'amo-add',
  title: 'One instruction that adds in memory',
  objective: 'Add to a shared number with one `amoadd.d` line, and read the number that was there before.',
  intro: [
    'An `amoadd.d` loads a number from memory, adds a register to it and stores the sum. RISC-V promises that no other thread can store to that place in between.',
    'Its first register gets the number that was in memory before the add.',
  ],
  program: asm`
.data
.balign 8
count:
    .dword 0
.text
.globl _start
_start:
    la t0, count
    li t1, 1
    amoadd.d t2, t1, (t0)
${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  memory: true,
  threads: {start: [{}, {}], turns: 'AABBAB'},
  question: {
    line: 10,
    until: 'end',
    text: 'Both threads run the `amoadd.d` on line 10, thread A first. What does `t2` of thread B hold at the end?',
    choices: [
      {value: 'A', label: '0, what `count` held at the start',
        mistake: 'Both threads read the number before either one adds',
        head: 'You chose A, but `t2` of thread B holds 1.',
        text: 'Thread A loaded 0 and stored 1 in one instruction. So thread B found 1 in `count` here, and its `t2` register got that 1.'},
      {value: 'B', label: '1', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Thread A loaded 0 and stored 1 in one instruction. So thread B found 1 in `count` here, and its `t2` register got that 1.'},
      {value: 'C', label: '2, the new number in `count`',
        mistake: 'The first register gets the sum',
        head: 'You chose C, but `t2` of thread B holds 1.',
        text: 'The first register gets the number from before the add. Thread B found 1 there, and stored 2 in `count` here.'},
    ],
    none: {head: 'The register `t2` of thread B holds 1.', text: 'Thread A loaded 0 and stored 1 in one instruction. So thread B found 1 in `count` here, and its `t2` register got that 1.'},
  },
  run: 'Choose Run. Compare `t2` in the boxes of thread A and thread B, and look at `count` under Memory.',
  follow: 'This time choose Step B until its `amoadd.d` line has run, and then Step A. Watch which thread gets 0 in its `t2` register.',
  why: [
    'The `amoadd.d` of thread A loaded 0, added 1 and stored 1, all in one instruction. Its `t2` got the 0.',
    'Then the `amoadd.d` of thread B found 1 and stored 2. It put the 1 in the `t2` register of thread B.',
    'So `count` ends at 2 in every order. The number in `t2` tells each thread whether it came first or second.',
    'The letters amo stand for atomic memory operation. Atomic means that nothing can come between its parts.',
    'An `amoadd.d` also needs an address that is a multiple of 8, as an `lr.d` does. The line with `.balign` and 8 puts `count` at such an address.',
  ],
  tries: ['Change the 1 on line 9 to 10. What do `count` and each `t2` hold now? Decide first, then run.'],
  takeaway: 'An `amoadd.d` adds to a number in memory with one instruction that no other thread can split. Its first register gets the number that was there before.',
  fix: {
    goal: ['Both threads add their own number in `a0` to the number `score` in memory. But the load, the add and the store can lose an update. Let one instruction do all three.', {list: [
      'Thread A has 30 in `a0` here, and thread B has 12',
      'The memory at `score` should hold 42',
      'The page also tries another number at `score` in memory, and the threads in several orders',
    ]}],
    program: asm`
.data
.balign 8
score:
    .dword 0
.text
.globl _start
_start:
    la t0, score
    ld t1, 0(t0)
    add t1, t1, a0
    sd t1, 0(t0)
${ENDING}`,
    memory: true,
    threads: {start: [{regs: {a0: 30}}, {regs: {a0: 12}}]},
    registers: ['a0', 't0', 't1'],
    expect: {memory: {score: [42]}},
    again: [{name: 'numbers', set: {score: [100]}, expect: {memory: {score: [142]}}}],
    hints: [
      {phase: 'crash', text: 'A thread broke off at a load or a store. Does `t0` still hold the address of `score` when that line runs?'},
      {phase: 'build', message: 'illegal operands `amoadd\\.d', text: 'An `amoadd.d` takes three registers: one for the old number, one with the number to add, and one with the address, in brackets.'},
      {phase: 'memory', holds: {score: [2]}, text: 'Each thread added 1. The number to add is in `a0` here. So the `amoadd.d` line should add that register.'},
      {phase: 'memory', holds: {score: [12]}, source: String.raw`\bamoadd\.d\b[\s\S]*\b[ls]d\b|\b[ls]d\b[\s\S]*\bamoadd\.d\b`, text: 'One update is still lost. The `ld` and the `sd` are still there. Let the `amoadd.d` take the place of all three lines.'},
      {phase: 'memory', holds: {score: [12]}, text: 'One update was lost: both threads loaded 0, and thread B stored over thread A. Let one `amoadd.d` load, add and store.',
        more: 'Take out the three lines from `ld` to `sd` here. One `amoadd.d` line should add `a0` to that memory instead.'},
      {phase: 'memory', holds: {score: [30]}, text: 'One update was lost. Let one `amoadd.d` load, add and store, in place of the three lines.'},
      {phase: 'memory', text: 'The number at `score` is not 42. Each thread should add its own number to it once, with one `amoadd.d` line.'},
      {phase: 'again', text: 'The sum is right only when `score` starts at 0. The `amoadd.d` adds to the number that is in memory, so let it do the adding.'},
      {phase: 'turns', source: String.raw`\bamoadd\.d\b`, text: 'The sum is right in one order of turns, but not in another. Is any load or store of `score` left beside the `amoadd.d`?'},
      {phase: 'turns', text: 'The sum is right in one order of turns, but not in another. The load, the add and the store can still be split by the other thread.'},
    ],
    general: 'Take out the load, the add and the store. Each thread should add its own number to `score` with one `amoadd.d` line.',
    solution: {change: [['    ld t1, 0(t0)\n    add t1, t1, a0\n    sd t1, 0(t0)\n', '    amoadd.d t1, a0, (t0)\n']], why: 'The `amoadd.d` loads, adds and stores in one instruction, so no thread can store between the load and the store of the other.'},
    pass: 'One `amoadd.d` now adds each number, and `score` holds 42 in every order. The page also tried another start.',
  },
};
