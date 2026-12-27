// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'not-zero',
  title: 'Numbers that are not zero',
  objective: 'Optional. Count the numbers of a list that are not 0, with no branch inside the loop.',
  intro: ['An `sltu` reads both numbers as unsigned. Then 0 is less than every number but 0 itself.'],
  action: 'run',
  model: {guess: 'counter'},
  registers: ['t1', 't2', 't3'],
  fix: {
    goal: ['Count the numbers that are not 0 with no branch inside the loop.', {list: [
      'The register `t2` should end with how many numbers of the list are not 0',
      'The address of the list is in `t0` and its length is in `t1`',
      'At most 1 guess should be wrong on the model processor',
    ]}],
    program: asm`
.data
list:
    .dword 0, 5, 0, 0, 8, 3, 0, 6

.text
.globl _start
_start:
    la t0, list
    li t1, 8
    li t2, 0
loop:
    ld t3, 0(t0)
    beq t3, x0, skip
    addi t2, t2, 1
skip:
    addi t0, t0, 8
    addi t1, t1, -1
    bne t1, x0, loop

${ENDING}`,
    expect: {t2: 4, model: {wrongGuesses: {atMost: 1}}},
    again: [
      {name: 'numbers', set: {list: [9, 0, 7, 1, 0, 2, 4, 5]}, expect: {t2: 6}},
      {name: 'length', register: 't1', from: 8, to: 3, expect: {t2: 1}},
      {name: 'last', set: {list: [0, 0, 0, 0, 0, 0, 0, 256]}, expect: {t2: 1}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. Does the count in `t1` still go down in each round?'},
      {phase: 'crash', source: String.raw`li\s+a7\s*,\s*93\s*\n\s*ecall\s*$`, text: 'The program loaded from an address where it has no memory. Does `t0` still start at `list` and go on by 8 in each round, and does the loop stop after the last number?'},
      {phase: 'registers', source: String.raw`^(?![^]*\bli\s+t1\s*,\s*8\b)`, text: 'The count in `t2` is not right. The list has 8 numbers. Does `t1` still start at 8, so that the loop looks at each number once?'},
      {phase: 'registers', regs: {t2: 8}, text: 'The count is 8: every number was counted. Count only the numbers that are not 0.'},
      {phase: 'registers', text: 'The count in `t2` is not right. An `sltu` puts 1 in its first register when its second register holds less than its third. Which register can stand second, so that the answer is 1 for every number but 0?',
        more: 'Every unsigned number but 0 is more than 0. So `x0` stands second, and the number in `t3` third.'},
      {phase: 'again', fails: ['length'], source: String.raw`\bld\s+t3\s*,\s*0\(t0\)`, text: 'Nearly. The page also tried a list of 3 numbers, and your loop did not stop in time. Let `t1` end the loop.'},
      {phase: 'again', fails: ['last'], text: 'Nearly. The page also tried a list where only the last number is not 0, and your count did not follow. Does each round load a whole number, 8 bytes after the one before?'},
      {phase: 'again', text: 'The count is right for this list only. The page tried other numbers, and your count did not follow. Let the loop look at each number.'},
      {phase: 'model', text: 'The count is right, but the branch inside the loop is still guessed wrong. Can an `sltu` put 1 or 0 in a register for each number?'},
    ],
    general: 'An `sltu` with `x0` second gives 1 for every number but 0. Add that to the count, in place of the branch and the `addi` after it.',
    solution: {change: [['    beq t3, x0, skip\n    addi t2, t2, 1\nskip:\n', '    sltu t3, x0, t3\n    add t2, t2, t3\n']],
      why: 'The `sltu` gives 1 for every number above 0, so adding its answer counts the numbers that are not 0 with no branch.'},
    pass: 'The count is right, and at most 1 guess is wrong on the model processor. The page also tried other numbers and another length.',
  },
};
