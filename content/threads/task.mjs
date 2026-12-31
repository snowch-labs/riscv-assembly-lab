// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'Repair a shared counter',
  objective: 'Mend a counter that two threads share, so that it is right in every order of turns.',
  intro: ['Two threads count the visitors at two doors of a museum. Everything you need is in lessons {lost-update} to {lock}.'],
  action: 'run',
  registers: ['a0', 't0', 't1'],
  memory: true,
  threads: {start: [{regs: {a0: 3}}, {regs: {a0: 4}}]},
  fix: {
    goal: ['Each thread adds 1 to `visitors` once for each visitor at its door. Thread A counts 3 visitors, and thread B counts 4. But some visitors get lost.', {list: [
      'Each thread starts with its number of visitors in `a0`',
      'The memory at `visitors` should hold 7',
      'The page also tries another number at `visitors` in memory, and the threads in several orders',
    ]}],
    program: asm`
.data
.balign 8
visitors:
    .dword 0
.text
.globl _start
_start:
    # a0: visitors at this door
    la t0, visitors
next:
    ld t1, 0(t0)
    addi t1, t1, 1
    sd t1, 0(t0)
    addi a0, a0, -1
    bne a0, x0, next
${ENDING}`,
    memory: true,
    threads: {start: [{regs: {a0: 3}}, {regs: {a0: 4}}]},
    expect: {memory: {visitors: [7]}},
    again: [{name: 'numbers', set: {visitors: [100]}, expect: {memory: {visitors: [107]}}}],
    hints: [
      {phase: 'crash', text: 'A thread broke off at a load or a store. Does `t0` still hold the address of `visitors` when that line runs?'},
      {phase: 'build', message: String.raw`illegal operands .amoadd\.d \S+,\s*-?\d+,`, text: 'An `amoadd.d` adds a register, not a number. Put the 1 in a register with `li` first, and add that register.'},
      {phase: 'build', message: 'illegal operands `amoadd\\.d', text: 'An `amoadd.d` takes three registers: one for the old number, one with the number to add, and one with the address, in brackets.'},
      {phase: 'build', message: 'illegal operands `lr\\.d', text: 'An `lr.d` takes two registers: one for the number that it loads, and one with the address, in brackets.'},
      {phase: 'build', message: 'illegal operands `sc\\.d', text: 'An `sc.d` takes three registers: one for its result, one with the number to store, and one with the address, in brackets.'},
      {phase: 'endless', source: String.raw`\bamoswap\.d\.aq\b`, text: 'A thread waits at the lock for ever. Does each thread give the lock back with an `amoswap.d.rl` after its store?'},
      {phase: 'endless', source: String.raw`\bsc\.d\b`, text: 'A thread tries again for ever. After an `sc.d` that did not store, the thread should go back to its `lr.d` and load again.'},
      {phase: 'endless', text: 'The program did not end. Each thread should count down `a0` once for each visitor, and stop when it reaches 0.'},
      {phase: 'memory', source: String.raw`\bsc\.d\b`, text: 'Some visitors got lost. Does the thread go back to its `lr.d` whenever its `sc.d` puts another number than 0 in its register?'},
      {phase: 'memory', holds: {visitors: [4]}, text: 'Updates were lost: some stores wrote over the store of the other thread. The load, the add and the store of `visitors` can be split.',
        more: 'Let one `amoadd.d` line add 1 to the memory at `visitors` here, in place of the load, the add and the store. Or use `lr.d` and `sc.d` lines, and try again.'},
      {phase: 'memory', holds: {visitors: [0]}, text: 'No visitor was added, and `visitors` still holds 0. Does the register that each step adds hold 1 there?'},
      {phase: 'memory', text: 'The number at `visitors` is not 7. Each thread should add 1 to `visitors` for each visitor, with one step that no other thread can split.'},
      {phase: 'again', text: 'The count is right only when `visitors` starts at 0. Each thread should add 1 to the number that is in memory.'},
      {phase: 'turns', text: 'The count is right in one order of turns, but not in another. A load and a store of `visitors` can still be split by the other thread.'},
    ],
    general: 'The load, the add and the store of `visitors` can be split by the other thread. Let one `amoadd.d` line add 1 to that memory.',
    solution: {change: [['    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n', '    li t1, 1\n    amoadd.d x0, t1, (t0)\n']], why: 'The `amoadd.d` adds 1 in one step that no other thread can split, so no visitor gets lost, and its old number goes to `x0` here.'},
    pass: 'Every visitor counts, and `visitors` holds 7 in every order of turns. The page also tried another start.',
  },
};
