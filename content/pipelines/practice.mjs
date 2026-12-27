// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'more-practice',
  title: 'Two numbers in each round',
  objective: 'Optional. Let a loop do the work of two rounds in one, so that it jumps half as often.',
  intro: ['A loop that jumps back less often loses fewer cycles. Here each round can add two numbers of the list. The length of the list is always even.'],
  action: 'run',
  model: true,
  registers: ['t0', 't1', 't2'],
  fix: {
    goal: ['Make the loop add two numbers in each round.', {list: [
      'The register `t2` should still end with the sum of the list',
      'The length in `t1` is even, and at least 2',
      'The loop should lose at most 4 cycles to its jumps',
    ]}],
    program: asm`
.data
list:
    .dword 3, 8, 5, 6, 2, 7

.text
.globl _start
_start:
    la t0, list
    li t1, 6
    li t2, 0
loop:
    ld t3, 0(t0)
    addi t0, t0, 8
    add t2, t2, t3
    addi t1, t1, -1
    bne t1, x0, loop

${ENDING}`,
    expect: {t2: 31, model: {lost: {atMost: 4}}},
    again: [
      {name: 'numbers', set: {list: [1, 2, 3, 4, 5, 6]}, expect: {t2: 21}},
      {name: 'length', register: 't1', from: 6, to: 4, expect: {t2: 22}},
      {name: 'two', register: 't1', from: 6, to: 2, expect: {t2: 11}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. If each round takes two numbers, the count in `t1` has to go down by 2, and it has to reach 0.'},
      {phase: 'crash', text: 'The loop went past the end of the list. If each round takes two numbers, how much should `t1` go down in each round?'},
      {phase: 'registers', source: String.raw`^(?![^]*\baddi\s+t1\s*,\s*t1\s*,\s*-2\b)(?=[^]*\baddi\s+t0\s*,\s*t0\s*,\s*16\b)`, text: 'Each round takes two numbers now, but the count in `t1` still goes down by 1. So the loop goes on past the end of the list.'},
      {phase: 'registers', text: 'The sum is not right. In each round, load the number at `t0` and the one 8 bytes after it. Then move `t0` on by 16.'},
      {phase: 'again', text: 'The sum is right for this list only. The page tried other lists and lengths. Does your loop use `t1` and load every number?'},
      {phase: 'model', text: 'Each jump back loses 2 cycles. With two numbers in each round, a list of 6 needs 3 rounds, and the branch jumps back twice.'},
    ],
    general: 'Load two numbers in each round, add both, move the address in `t0` on by 16, and take 2 from the count.',
    solution: {change: [['    ld t3, 0(t0)\n    addi t0, t0, 8\n    add t2, t2, t3\n    addi t1, t1, -1\n', '    ld t3, 0(t0)\n    ld t4, 8(t0)\n    addi t0, t0, 16\n    add t2, t2, t3\n    add t2, t2, t4\n    addi t1, t1, -2\n']],
      why: 'Each round takes two numbers, so the loop needs half as many rounds and its branch jumps back half as often.'},
    pass: 'The loop jumps back half as often now. The page also tried other lists and lengths.',
  },
};
