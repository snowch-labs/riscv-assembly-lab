// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'best-score',
  title: 'Keep the best score',
  objective: 'Keep the largest of two numbers in memory with one `amomax.d` line.',
  intro: [
    'An `amomax.d` compares a register with 8 bytes in memory, and stores the larger of the two there. As `amoadd.d` does, it works in one step, and its first register gets the old number.',
  ],
  action: 'run',
  registers: ['a0', 't0', 't1'],
  memory: true,
  threads: {start: [{regs: {a0: 70}}, {regs: {a0: 85}}]},
  fix: {
    goal: ['Two players finish a game at the same time, and each thread keeps the best score in the number `best` in memory. Thread A has 70 in `a0` here, and thread B has 85. But in some orders the best score is lost.', {list: [
      'The memory at `best` should hold 85, the largest of 60, 70 and 85',
      'The page also tries other numbers at `best` in memory, and the threads in several orders',
    ]}],
    program: asm`
.data
.balign 8
best:
    .dword 60
.text
.globl _start
_start:
    la t0, best
    ld t1, 0(t0)
    bge t1, a0, done
    sd a0, 0(t0)
done:
${ENDING}`,
    memory: true,
    threads: {start: [{regs: {a0: 70}}, {regs: {a0: 85}}]},
    expect: {memory: {best: [85]}},
    again: [
      {name: 'higher', set: {best: [90]}, expect: {memory: {best: [90]}}},
      {name: 'between', set: {best: [80]}, expect: {memory: {best: [85]}}},
    ],
    hints: [
      {phase: 'crash', text: 'A thread broke off at a load or a store. Does `t0` still hold the address of `best` when that line runs?'},
      {phase: 'build', message: 'illegal operands `amomax\\.d', text: 'An `amomax.d` takes three registers: one for the old number, one with the number to compare, and one with the address, in brackets.'},
      {phase: 'memory', holds: {best: [70]}, text: 'The best score 85 was lost: thread B stored it, and then thread A stored 70 over it. Let one `amomax.d` compare and store.'},
      {phase: 'memory', text: 'The number at `best` is not 85. One `amomax.d` line should keep the larger of `a0` and that memory.'},
      {phase: 'again', text: 'The score is right for these numbers only. The page put other numbers at `best` in memory. Compare `a0` with the number that is there.'},
      {phase: 'turns', text: 'The score is right in one order of turns, but not in another. The other thread can store between a load and a store. Let one `amomax.d` do both.'},
    ],
    general: 'The load, the compare and the store can be split by the other thread. Let one `amomax.d` line keep the larger of `a0` and the number in memory.',
    solution: {change: [['    ld t1, 0(t0)\n    bge t1, a0, done\n    sd a0, 0(t0)\n', '    amomax.d x0, a0, (t0)\n']], why: 'The `amomax.d` compares and stores in one step, so no thread can store a smaller score over a larger one.'},
    pass: 'The best score stays in `best` in every order of turns. The page also tried other numbers there.',
  },
};
