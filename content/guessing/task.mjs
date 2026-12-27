// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'Count without guessing',
  objective: 'Count the numbers above a limit with no branch inside the loop, so that the model processor has nothing to guess wrong.',
  intro: ['This loop counts the numbers of a list that are above a limit, and the model processor guesses its branch wrong again and again. Everything you need is in lesson {data-branch}, and `slt` from lesson {compare}.'],
  action: 'run',
  model: {guess: 'counter'},
  registers: ['t1', 't2', 't3', 't4'],
  fix: {
    goal: ['Count the numbers above the limit with no branch inside the loop.', {list: [
      'The register `t2` should end with how many numbers of the list are above the limit in `t4`',
      'The address of the list is in `t0` and its length is in `t1`',
      'At most 1 guess should be wrong on the model processor, at the end of the loop',
    ]}],
    program: asm`
.data
list:
    .dword 6, 3, 8, 2, 9, 5, 7, 1

.text
.globl _start
_start:
    la t0, list
    li t1, 8
    li t4, 5
    li t2, 0
loop:
    ld t3, 0(t0)
    bge t4, t3, small
    addi t2, t2, 1
small:
    addi t0, t0, 8
    addi t1, t1, -1
    bne t1, x0, loop

${ENDING}`,
    expect: {t2: 4, model: {wrongGuesses: {atMost: 1}}},
    again: [
      {name: 'numbers', set: {list: [9, 8, 7, 6, 1, 2, 3, 7]}, expect: {t2: 5}},
      {name: 'limit', register: 't4', from: 5, to: 7, expect: {t2: 2}},
      {name: 'length', register: 't1', from: 8, to: 4, expect: {t2: 2}},
      {name: 'moved', address: 0x40000, expect: {t2: 4}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. Does the count in `t1` still go down in each round?'},
      {phase: 'crash', source: String.raw`li\s+a7\s*,\s*93\s*\n\s*ecall\s*$`, text: 'The program loaded from an address where it has no memory. Does `t0` still start at `list` and go on by 8 in each round, and does the loop stop after the last number?'},
      {phase: 'registers', source: String.raw`^(?![^]*\bli\s+t1\s*,\s*8\b)`, text: 'The count in `t2` is not right. The list has 8 numbers. Does `t1` still start at 8, so that the loop looks at each number once?'},
      {phase: 'registers', regs: {t2: 8}, source: String.raw`\baddi\s+t0\s*,\s*t0\s*,\s*8\b`, text: 'The count is 8: every number was counted. Count only the numbers above the limit.'},
      {phase: 'registers', text: 'The count in `t2` is not right. An `slt` puts 1 in its first register when its second register holds less than its third. Which register should come second, and which third?',
        more: 'A number is above the limit when the limit is less than the number. So the limit in `t4` comes second, and the number in `t3` third.'},
      {phase: 'again', fails: ['limit'], text: 'Nearly. The page tried another limit in `t4` and your count did not follow. Compare each number with `t4` itself.'},
      {phase: 'again', fails: ['length'], text: 'Nearly. The page also tried a list of 4 numbers, and your loop did not stop in time. Let `t1` end the loop.'},
      {phase: 'again', text: 'The count is right for this list only. The page tried other numbers, and your count did not follow. Let the loop compare each number.'},
      {phase: 'model', text: 'The count is right, but a branch inside the loop is still guessed wrong. Look at the table. Which branch is wrong, and can an `slt` do its work?',
        more: 'Let an `slt` put 1 or 0 in a register, and add that register to the count. Then the `bge` and the `addi` after it are not needed.'},
    ],
    general: 'A number is above the limit when the limit is less than the number. An `slt` gives 1 for that and 0 if not, and the loop can add it to the count with no branch.',
    solution: {change: [['    bge t4, t3, small\n    addi t2, t2, 1\nsmall:\n', '    slt t3, t4, t3\n    add t2, t2, t3\n']],
      why: 'The `slt` gives 1 for a number above the limit and 0 for the others, so adding its answer counts with no branch.'},
    pass: 'The count is right, and at most 1 guess is wrong on the model processor. The page also tried other numbers, another limit and another length.',
  },
};
