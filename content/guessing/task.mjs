// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'Count without guessing',
  objective: 'Count the numbers above a limit with no branch inside the loop, and keep the count right.',
  intro: ['This loop counts the numbers of a list that are above a limit. Its branch depends on the numbers, so the processor guesses it wrong often. Everything you need is in lesson {data-branch}, and in the instruction `slt` from Chapter 2.'],
  action: 'run',
  model: {guess: 'counter'},
  registers: ['t0', 't1', 't2'],
  fix: {
    goal: ['Take the branch out of the loop.', {list: [
      'The register `t1` should still end with how many numbers of the list are above the limit',
      'The register `t3` holds the address of the list, and `t2` the limit',
      'The processor should guess wrong at most once',
    ]}, 'The instruction `slt` leaves 1 when its first number is less than its second, and 0 when it is not.'],
    program: asm`
.data
list:
    .dword 42, 17, 88, 63
    .dword 5, 91, 30, 12

.text
.globl _start
_start:
    la t3, list
    li t0, 8
    li t1, 0
    li t2, 50
loop:
    ld t4, 0(t3)
    bge t2, t4, small
    addi t1, t1, 1
small:
    addi t3, t3, 8
    addi t0, t0, -1
    bne t0, x0, loop

${ENDING}`,
    expect: {t1: 3, model: {wrong: {atMost: 1}}},
    again: [
      {name: 'numbers', set: {list: [60, 70, 10, 80, 20, 90, 51, 50]}, expect: {t1: 5}},
      {name: 'limit', register: 't2', from: 50, to: 20, expect: {t1: 5}},
      {name: 'last', set: {list: [10, 60, 20, 70, 30, 80, 40, 90]}, expect: {t1: 4}},
      {name: 'moved', address: 0x40000, expect: {t1: 3}},
    ],
    hints: [
      {phase: 'crash', text: 'The program loaded from an address where it has no memory. Does `t3` hold the address of the list, and move on by 8 in each round until `t0` reaches 0?'},
      {phase: 'endless', text: 'The loop never ends. Does the count in `t0` still go down by 1 in each round?'},
      {phase: 'registers', regs: {t1: 5}, source: String.raw`\bslt\s+\w+\s*,\s*t4\s*,\s*t2\b`, text: 'The count is 5, the numbers below the limit. Which number comes first in your `slt`? It leaves 1 when the first is less than the second.'},
      {phase: 'registers', regs: {t1: 8}, source: String.raw`^(?![^]*\bslt)`, text: 'The count is 8: one for every number. Each round has to add the 1 or 0 that `slt` left, not always 1.'},
      {phase: 'registers', text: 'The register `t1` should end with 3, for 88, 63 and 91, the numbers above 50. Does `t2` still hold the limit, and does each round add the 1 or 0 that comparing gives?'},
      {phase: 'again', fails: ['last'], text: 'Nearly. The page also tried a list whose last number is above the limit, and your count missed it. Does the loop look at all 8 numbers?'},
      {phase: 'again', fails: ['limit'], text: 'Nearly. The page also tried the limit 20, and your count did not follow. Leave the list as it was, and compare each number with what `t2` holds.'},
      {phase: 'again', text: 'The count is right for this list only. The page tried other numbers, and your count did not follow. Compare each number with the limit that `t2` holds.'},
      {phase: 'model', text: 'The processor still guesses wrong too often. The branch inside the loop depends on each number. Can `slt` give 1 or 0 for each number, so that the loop adds that and needs no branch?'},
    ],
    general: 'The branch inside the loop depends on the numbers. With the limit first and the number second, `slt` leaves 1 for a number above the limit. Add that to the count, with no branch.',
    solution: {change: [['    bge t2, t4, small\n    addi t1, t1, 1\nsmall:\n', '    slt t5, t2, t4\n    add t1, t1, t5\n']],
      why: 'The `slt` leaves 1 for a number above the limit and 0 for the others, so adding it counts them with no branch to guess.'},
    pass: 'The count is right, and the processor guesses wrong only once, when the loop ends. The page also tried other numbers, another limit, and a list at another address.',
  },
};
