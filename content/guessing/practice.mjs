// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'more-practice',
  title: 'Add without guessing',
  objective: 'Add the numbers above a limit with no branch inside the loop.',
  intro: ['This loop adds the numbers of a list that are above a limit, and its branch is hard to guess. This time the loop has to add the number itself, not 1.'],
  action: 'run',
  model: {guess: 'counter'},
  registers: ['t0', 't1', 't2'],
  fix: {
    goal: ['Take the branch out of the loop.', {list: [
      'The register `t1` should still end with the sum of the numbers above the limit',
      'The register `t3` holds the address of the list, and `t2` the limit',
      'The processor should guess wrong at most once',
    ]}, 'A number times 1 is the number, and times 0 it is 0.'],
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
    add t1, t1, t4
small:
    addi t3, t3, 8
    addi t0, t0, -1
    bne t0, x0, loop

${ENDING}`,
    expect: {t1: 242, model: {wrong: {atMost: 1}}},
    again: [
      {name: 'numbers', set: {list: [60, 70, 10, 80, 20, 90, 51, 50]}, expect: {t1: 351}},
      {name: 'limit', register: 't2', from: 50, to: 20, expect: {t1: 314}},
      {name: 'last', set: {list: [10, 60, 20, 70, 30, 80, 40, 90]}, expect: {t1: 300}},
      {name: 'moved', address: 0x40000, expect: {t1: 242}},
    ],
    hints: [
      {phase: 'crash', text: 'The program loaded from an address where it has no memory. Does `t3` hold the address of the list, and move on by 8 in each round until `t0` reaches 0?'},
      {phase: 'endless', text: 'The loop never ends. Does the count in `t0` still go down by 1 in each round?'},
      {phase: 'registers', regs: {t1: 3}, text: 'The sum is 3: the loop added the 1 that `slt` gave, not the number. Multiply the number by that 1 or 0 first.'},
      {phase: 'registers', regs: {t1: 106}, source: String.raw`\bslt\s+\w+\s*,\s*t4\s*,\s*t2\b`, text: 'The sum is 106, the numbers below the limit. Which number comes first in your `slt`? It leaves 1 when the first is less than the second.'},
      {phase: 'registers', text: 'The register `t1` should end with 88 + 63 + 91, which is 242, the numbers above 50. Does `t2` still hold the limit? Does each round multiply the number by the 1 or 0 that `slt` gave, and add that?'},
      {phase: 'again', fails: ['last'], text: 'Nearly. The page also tried a list whose last number is above the limit, and your sum missed it. Does the loop look at all 8 numbers?'},
      {phase: 'again', fails: ['limit'], text: 'Nearly. The page also tried the limit 20, and your sum did not follow. Leave the list as it was, and compare each number with what `t2` holds.'},
      {phase: 'again', text: 'The sum is right for this list only. The page tried other numbers, and your sum did not follow. Compare each number with the limit that `t2` holds, and add it.'},
      {phase: 'model', text: 'The processor still guesses wrong too often. Can `slt` give 1 or 0 for each number, and `mul` turn the number into itself or 0, so that the loop needs no branch?'},
    ],
    general: 'The instruction `slt` gives 1 for a number above the limit and 0 for the others. Multiply the number by it with `mul` and add the result to the sum. No branch is left to guess.',
    solution: {change: [['    bge t2, t4, small\n    add t1, t1, t4\nsmall:\n', '    slt t5, t2, t4\n    mul t5, t5, t4\n    add t1, t1, t5\n']],
      why: 'Multiplying by the 1 or 0 that `slt` gives leaves the number or 0, so the sum needs no branch.'},
    pass: 'The sum is right, and the processor guesses wrong only once, when the loop ends. The page also tried other numbers, another limit, and a list at another address.',
  },
};
