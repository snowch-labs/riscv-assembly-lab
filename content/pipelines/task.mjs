// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'Make a loop faster',
  objective: 'Change the order of a loop so that nothing waits, and keep its sum right.',
  intro: ['This loop adds the numbers of a list, and it waits in every round. Everything you need is in lessons {wait-load} and {jump-cost}.'],
  action: 'run',
  model: true,
  registers: ['t0', 't1', 't2', 't3'],
  fix: {
    goal: ['Make the loop faster on the model processor.', {list: [
      'The register `t2` should still end with the sum of the list',
      'The address of the list is in `t0` and its length is in `t1`',
      'The program should take at most 34 cycles',
    ]}, 'Look at the grid after a run. Which instruction waits in each round, and what can stand in front of it?'],
    program: asm`
.data
list:
    .dword 3, 8, 5, 6

.text
.globl _start
_start:
    la t0, list
    li t1, 4
    li t2, 0
loop:
    ld t3, 0(t0)
    add t2, t2, t3
    addi t0, t0, 8
    addi t1, t1, -1
    bne t1, x0, loop

${ENDING}`,
    expect: {t2: 22, model: {cycles: {atMost: 34}}},
    again: [
      {name: 'numbers', set: {list: [1, 2, 3, 4]}, expect: {t2: 10}},
      {name: 'length', register: 't1', from: 4, to: 2, expect: {t2: 11}},
      {name: 'moved', address: 0x40000, expect: {t2: 22}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. Does the count in `t1` still go down in each round?'},
      {phase: 'crash', text: 'The program loaded from an address where it has no memory. Does the `ld` still come before the `addi` that moves the address on?'},
      {phase: 'registers', source: String.raw`\baddi\s+t0\s*,\s*t0\s*,\s*8\b[^]*\bld\s+t3\b`, text: 'The sum misses the first number of the list. Your loop moves the address in `t0` on before it loads. Load first, then move the address on.'},
      {phase: 'registers', text: 'The sum is not right now. Did a line move to a place where its register does not yet hold what it needs?'},
      {phase: 'again', fails: ['length'], text: 'Nearly. The page also tried a list of 2 numbers, and your loop did not stop in time. Let `t1` end the loop.'},
      {phase: 'again', text: 'The 22 is right for this list only. The page tried other numbers, and your sum did not follow. Let the loop load each number.'},
      {phase: 'model', model: {waits: 4}, text: 'The `add` still waits in every round, because it comes straight after the `ld` that it needs. Which line of the loop does not need the loaded number?'},
      {phase: 'model', text: 'Look at the grid. Find the dashed boxes, and the instruction just before each one. What can stand in between?'},
    ],
    general: 'In each round the `add` comes straight after the `ld` that it needs, so it waits a cycle. Move a line that does not need the number between them.',
    solution: {change: [['    add t2, t2, t3\n    addi t0, t0, 8\n', '    addi t0, t0, 8\n    add t2, t2, t3\n']],
      why: 'The `addi` does not need the loaded number, so it fills the cycle that the `add` used to wait.'},
    pass: 'The loop no longer waits, and the sum is right. The page also tried other numbers and another length.',
  },
};
