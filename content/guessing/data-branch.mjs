// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'data-branch',
  title: 'A branch on the data',
  objective: 'See that a branch on the data is often guessed wrong, and count without that branch.',
  intro: [
    'Some branches depend on the data, such as whether a bit is 1. The count of lesson {remember} only knows how the branch went before, and it cannot know the next bit.',
    'This loop looks at the lowest 8 bits of `t0` one by one, and counts the bits that are 0. An `andi` with 1 keeps only the lowest bit, and `srli` moves the next bit there.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 0xa5
    li t1, 8
    li t2, 0
loop:
    andi t3, t0, 1
    bne t3, x0, one
    addi t2, t2, 1
one:
    srli t0, t0, 1
    addi t1, t1, -1
    bne t1, x0, loop

${ENDING}`,
  action: 'run',
  // Run shows all that the question needs, and stepping would show nothing more.
  noStep: true,
  model: {guess: 'counter'},
  hex: true,
  registers: ['t0', 't1', 't2'],
  question: {
    line: 9,
    until: 'end',
    text: 'The bits of 0xa5 are 1010 0101. The branch on line 9 runs 8 times, once for each bit. How often does the model processor guess it wrong?',
    choices: [
      {value: 'A', label: 'Once, because the count learns the branch',
        mistake: 'Any branch is learned after a few rounds',
        head: 'You chose A, but it is guessed wrong 6 times.',
        text: 'The count learns a branch that goes the same way again and again. This one goes the other way after almost every bit.'},
      {value: 'B', label: '4 times, half of them',
        mistake: 'A guess is wrong half the time at most',
        head: 'You chose B, but it is guessed wrong 6 times.',
        text: 'The count follows how the branch went before. When the branch changes its way each time, the count is a step behind, and wrong more often than a coin would be.'},
      {value: 'C', label: '6 times', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The count follows how the branch went before. The branch changes its way after almost every bit, so the count is a step behind.'},
    ],
    none: {head: 'It is guessed wrong 6 times.', text: 'The count follows how the branch went before. The branch changes its way after almost every bit, so the count is a step behind.'},
  },
  run: 'Choose Run. In the table, look at the first row: the branch `bne` from line 9.',
  why: [
    'The branch jumps for a bit that is 1, and the bit changes after almost every round. The count was wrong 6 times of 8.',
    'A guess from the past works for a loop, which does the same thing again and again. It often fails for a branch that follows the data, because the next number can be anything.',
    'A program can often get the same answer without the branch. A program without the branch has nothing to guess.',
  ],
  tries: ['Change 0xa5 on line 4 to 0x0f, so that the bits are 0000 1111. How often is the branch guessed wrong now? Decide first, then run the program.'],
  takeaway: 'A branch that depends on the data is often guessed wrong, whatever the rule. Where a calculation gives the same answer, the program has no branch to guess.',
  fix: {
    goal: ['This loop counts the odd numbers of a list, with a branch inside the loop. On the model processor 6 guesses are wrong.', {list: [
      'The register `t4` should end with how many numbers of the list are odd',
      'At most 1 guess should be wrong on the model processor, at the end of the loop',
    ]}],
    program: asm`
.data
nums:
    .dword 4, 11, 6, 13, 9, 2

.text
.globl _start
_start:
    la t5, nums
    li t6, 6
    li t4, 0
loop:
    ld t0, 0(t5)
    andi t0, t0, 1
    beq t0, x0, skip
    addi t4, t4, 1
skip:
    addi t5, t5, 8
    addi t6, t6, -1
    bne t6, x0, loop

${ENDING}`,
    registers: ['t0', 't4', 't5', 't6'],
    expect: {t4: 3, model: {wrongGuesses: {atMost: 1}}},
    again: [
      {name: 'more odd', set: {nums: [1, 3, 5, 7, 9, 2]}, expect: {t4: 5}},
      {name: 'none odd', set: {nums: [2, 4, 6, 8, 10, 12]}, expect: {t4: 0}},
      {name: 'last odd', set: {nums: [2, 4, 6, 8, 10, 7]}, expect: {t4: 1}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. Does `t6` still go down in each round?'},
      {phase: 'crash', source: String.raw`li\s+a7\s*,\s*93\s*\n\s*ecall\s*$`, text: 'The program loaded from an address where it has no memory. Does `t5` still start at `nums` and go on by 8 in each round, and does the loop stop after the last number?'},
      {phase: 'registers', source: String.raw`^(?![^]*\bli\s+t6\s*,\s*6\b)`, text: 'The count in `t4` is not right. The list has 6 numbers. Does `t6` still start at 6, so that the loop looks at each number once?'},
      {phase: 'registers', regs: {t4: 6}, source: String.raw`\baddi\s+t4\s*,\s*t4\s*,\s*1\b`, text: 'The count is 6: every number was counted. After the `andi` the register `t0` holds 1 for an odd number and 0 for an even one. Add that, and not 1.'},
      {phase: 'registers', text: 'The count in `t4` is not right. After the `andi` the register `t0` holds 1 for an odd number and 0 for an even one. What does the count need from it?'},
      {phase: 'again', fails: ['last odd'], text: 'Nearly. The page also tried a list whose last number is odd, and your count left it out. Does the loop look at all 6 numbers?'},
      {phase: 'again', text: 'The count is right for this list only. The page tried other numbers, and your count did not follow. Let the loop look at each number.'},
      {phase: 'model', text: 'Look at the table. The branch after the `andi` is guessed wrong again and again, because the numbers are odd and even in no order. After the `andi` the register `t0` holds 1 or 0. What can the program do with it, without a branch?',
        more: 'Add `t0` to the count. That adds 1 for an odd number and 0 for an even one, and the branch and the `addi` are not needed.'},
    ],
    general: 'After the `andi` the register `t0` holds 1 for an odd number and 0 for an even one. Add it to the count, in place of the branch and the `addi` after it.',
    solution: {change: [['    beq t0, x0, skip\n    addi t4, t4, 1\nskip:\n', '    add t4, t4, t0\n']],
      why: 'The `andi` leaves 1 for an odd number and 0 for an even one, so adding it counts the odd numbers with no branch to guess.'},
    pass: 'The count is right, and at most 1 guess is wrong on the model processor. The page also tried other lists.',
  },
};
