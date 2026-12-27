// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'data-branch',
  title: 'A branch that cannot be guessed',
  objective: 'See why a branch that depends on the numbers is guessed wrong often, and write the program without it.',
  intro: [
    'A loop branch is easy to guess: it does the same thing round after round. Some branches depend on the numbers instead, such as "is this bit 1?". When the numbers follow no pattern, neither does the branch.',
    'The model processor still keeps its count from 0 to 3 for each branch, as in the last lesson.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t2, 105
    li t0, 8
    li t1, 0
loop:
    andi t5, t2, 1
    beq t5, x0, skip
    addi t1, t1, 1
skip:
    srli t2, t2, 1
    addi t0, t0, -1
    bne t0, x0, loop

${ENDING}`,
  action: 'run',
  model: {guess: 'counter'},
  registers: ['t1', 't2'],
  question: {
    line: 9,
    until: 'end',
    text: 'The loop counts the 1 bits of 105, from the lowest bit up. The branch on line 9 jumps over the `addi` when a bit is 0. How many of its 8 guesses are wrong?',
    choices: [
      {value: 'A', label: 'Once, as for a loop',
        mistake: 'The counter learns any branch',
        head: 'You chose A, but 6 of the 8 guesses are wrong.',
        text: 'The counter learns a branch that keeps doing the same thing. This one jumps for each 0 bit, and the bits of 105 follow no pattern.'},
      {value: 'B', label: '6 of the 8', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The bits of 105 follow no pattern, so what the branch did last time says little about the next time. The guess is wrong 6 times.'},
      {value: 'C', label: 'All 8',
        mistake: 'A branch with no pattern is always guessed wrong',
        head: 'You chose C, but 6 of the 8 guesses are wrong.',
        text: 'The guess is right when the count already says "does not jump" and the bit is 1. That happens in rounds 1 and 7.'},
    ],
    none: {head: '6 of the 8 guesses are wrong.', text: 'The bits of 105 follow no pattern, so what the branch did last time says little about the next time.'},
  },
  run: 'Choose Run. Look at the row of the branch on line 9, and compare it with the bits of 105.',
  why: [
    'From the lowest bit up, 105 is 1 0 0 1 0 1 1 0. The branch jumps for each 0, so its letters are N J J N J N N J.',
    'The counter follows what the branch did lately, but the next bit can be 0 or 1. So the guess is wrong 6 times, and costs 12 cycles.',
    'The branch of the loop on line 14 is wrong once, when the loop ends, as before.',
  ],
  tries: ['Change the 105 on line 4 to 255, whose 8 bits are all 1. How many wrong guesses has the branch on line 9 now? Decide first, then run the program.'],
  takeaway: 'A branch that depends on the numbers can be guessed only as well as the numbers follow a pattern. A program that gets the same result without the branch gives the processor nothing to guess.',
  fix: {
    goal: ['This loop counts the odd numbers of a list with a branch, as the example does, and the processor guesses wrong often. The instruction `andi` with 1 leaves 1 for an odd number and 0 for an even one.', {list: [
      'The register `t1` should still end with how many numbers of the list are odd',
      'The address of the list is in `t2`',
      'The processor should guess wrong at most once',
    ]}],
    program: asm`
.data
numbers:
    .dword 2, 5, 7, 4, 3, 8, 1, 9

.text
.globl _start
_start:
    la t2, numbers
    li t0, 8
    li t1, 0
loop:
    ld t3, 0(t2)
    andi t4, t3, 1
    beq t4, x0, even
    addi t1, t1, 1
even:
    addi t2, t2, 8
    addi t0, t0, -1
    bne t0, x0, loop

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t1: 5, model: {wrong: {atMost: 1}}},
    again: [
      {name: 'numbers', set: {numbers: [2, 4, 6, 8, 1, 3, 5, 7]}, expect: {t1: 4}},
      {name: 'last', set: {numbers: [1, 3, 5, 7, 9, 11, 13, 2]}, expect: {t1: 7}},
      {name: 'moved', address: 0x40000, expect: {t1: 5}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. Does the count in `t0` still go down by 1 in each round?'},
      {phase: 'crash', text: 'The program loaded from an address where it has no memory. Does `t2` hold the address of the list, and move on by 8 in each round until `t0` reaches 0?'},
      {phase: 'registers', regs: {t1: 8}, text: 'The count is 8: one for every number. Each round has to add what `andi` left, 1 for an odd number and 0 for an even one, not always 1.'},
      {phase: 'registers', regs: {t1: 3}, text: 'The count is 3, the even numbers. An odd number leaves 1 after `andi` with 1, so that is the number to add.'},
      {phase: 'registers', text: 'The register `t1` should end with 5, for 5, 7, 3, 1 and 9. Does each round add to `t1` the 1 or 0 that `andi` left?'},
      {phase: 'again', fails: ['last'], text: 'Nearly. The page also tried a list that ends with an even number, and your count did not follow. Does the loop load each of the 8 numbers, from the first to the last?'},
      {phase: 'again', text: 'The count is right for this list only. The page tried other numbers, and your count did not follow. Let the loop look at each number.'},
      {phase: 'model', text: 'The processor still guesses wrong too often. The branch inside the loop depends on each number. The instruction `andi` already leaves 1 for an odd number and 0 for an even one. Can the loop add that to `t1` instead, with no branch?'},
    ],
    general: 'The branch inside the loop depends on the numbers, so the processor guesses it wrong often. The instruction `andi` leaves 1 or 0. Add that to the count, and no branch is left to guess.',
    solution: {change: [['    beq t4, x0, even\n    addi t1, t1, 1\neven:\n', '    add t1, t1, t4\n']],
      why: 'The `andi` leaves 1 for an odd number and 0 for an even one, so adding it counts the odd numbers with no branch to guess.'},
    pass: 'The processor now guesses wrong once, when the loop ends. The page also tried other numbers, and a list at another address.',
  },
};
