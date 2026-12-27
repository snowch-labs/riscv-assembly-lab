// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'remember',
  title: 'A processor that remembers',
  objective: 'Count the wrong guesses of a processor that remembers what each branch did.',
  intro: [
    'Real processors do not guess "does not jump" every time. They remember what each branch did, and guess that it does the same again.',
    'From here on, the model processor keeps a count from 0 to 3 for each branch. It adds 1 when the branch jumps, and takes 1 off when it does not. At 2 or 3 it guesses "jumps". After two jumps in a row the count is 3, so one surprise does not change the guess. A branch that it has never met starts at 2 when it goes back, as a loop does, and at 1 otherwise.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 3
    li t1, 0
outer:
    li t2, 4
inner:
    addi t1, t1, 1
    addi t2, t2, -1
    bne t2, x0, inner
    addi t0, t0, -1
    bne t0, x0, outer

${ENDING}`,
  action: 'run',
  model: {guess: 'counter'},
  registers: ['t0', 't1', 't2'],
  question: {
    line: 11,
    until: 'end',
    text: 'The inner loop runs 4 rounds, and the outer loop runs it 3 times. How many times is the guess for the branch on line 11 wrong?',
    choices: [
      {value: 'A', label: '9 times, as in the last lesson',
        mistake: 'Remembering changes nothing for a loop',
        head: 'You chose A, but the guess is wrong 3 times.',
        text: 'This processor remembers that the branch jumped, and guesses "jumps" again. It is wrong only when the inner loop ends.'},
      {value: 'B', label: '3 times', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The branch is wrong once each time the inner loop ends, 3 times in all. One surprise takes the count from 3 to 2 only, so the next run of the inner loop starts with the right guess.'},
      {value: 'C', label: 'Once',
        mistake: 'After one wrong guess the processor knows the loop',
        head: 'You chose C, but the guess is wrong 3 times.',
        text: 'The count goes up when the branch jumps, and back down at each end. The processor never learns that the fourth round ends the loop, so it is wrong at each of the 3 ends.'},
    ],
    none: {head: 'The guess is wrong 3 times.', text: 'The processor guesses "jumps", and is wrong only when the inner loop ends, once in each of its 3 runs.'},
  },
  run: 'Choose Run. The panel shows both branches: the one of the inner loop and the one of the outer loop.',
  why: [
    'The branch on line 11 goes back, so its count starts at 2, and the first guess is "jumps". It jumps 3 times, and the count rises to 3.',
    'In the fourth round it does not jump: one wrong guess, and the count goes down to 2. The next time the inner loop starts, the guess is "jumps" again, and it is right.',
    'So the guess is wrong once at each end of the inner loop, 3 times. The branch of the outer loop on line 13 is wrong once, when it ends.',
  ],
  tries: ['Change the 4 on line 7 to 8, so that the inner loop runs 8 rounds. How many wrong guesses has its branch now? Decide first, then run the program.'],
  takeaway: 'A processor that remembers each branch guesses a loop well: it is wrong once each time the loop ends. A branch that changes direction every time fools it.',
  fix: {
    goal: ['This program adds the second, fourth, sixth and eighth numbers of the list. In each round a branch skips the number when `t0` is even, so it jumps, then does not, then jumps, in turn. The processor guesses wrong every time.', {list: [
      'The register `t1` should still end with the sum of the second, fourth, sixth and eighth numbers',
      'The address of the list is in `t3`',
      'The processor should guess wrong at most once',
    ]}],
    program: asm`
.data
list:
    .dword 4, 7, 1, 9, 6, 3, 8, 5

.text
.globl _start
_start:
    la t3, list
    li t0, 8
    li t1, 0
loop:
    andi t5, t0, 1
    beq t5, x0, skip
    ld t4, 0(t3)
    add t1, t1, t4
skip:
    addi t3, t3, 8
    addi t0, t0, -1
    bne t0, x0, loop

${ENDING}`,
    registers: ['t0', 't1', 't3'],
    expect: {t1: 24, model: {wrong: {atMost: 1}}},
    again: [
      {name: 'numbers', set: {list: [1, 2, 3, 4, 5, 6, 7, 8]}, expect: {t1: 20}},
      {name: 'moved', address: 0x40000, expect: {t1: 24}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. Does the count in `t0` still reach 0? If it goes down by 2 in each round, it has to start at an even number.'},
      {phase: 'crash', text: 'The program loaded from an address where it has no memory. Does `t3` hold the address of the list, and does the loop stop when `t0` reaches 0, after the last pair of numbers?'},
      {phase: 'registers', regs: {t1: 19}, text: 'The sum is 19, not 24. Does each round load the second of its two numbers, 8 bytes after the first, before it adds? Does the loop run 4 rounds?'},
      {phase: 'registers', text: 'The register `t1` should end with 7 + 9 + 3 + 5, which is 24. Does each round load the second of two numbers, and does the address in `t3` move on by two numbers?'},
      {phase: 'again', text: 'The sum is right for this list only. The page tried other numbers, and your sum did not follow. Let the loop load each number that it adds.'},
      {phase: 'model', text: 'The processor still guesses wrong too often. The branch inside the loop changes direction every round, and the counter cannot follow it. Can each round take two numbers and add the second, so that no branch inside the loop is needed?'},
    ],
    general: 'The branch inside the loop goes one way, then the other, so the counter is always wrong. Take two numbers in each round, add the second, and the branch is not needed.',
    solution: {change: [['    li t0, 8\n', '    li t0, 4\n'], ['    andi t5, t0, 1\n    beq t5, x0, skip\n    ld t4, 0(t3)\n    add t1, t1, t4\nskip:\n    addi t3, t3, 8\n', '    ld t4, 8(t3)\n    add t1, t1, t4\n    addi t3, t3, 16\n']],
      why: 'Taking two numbers in each round and adding the second leaves only the branch of the loop, which is guessed wrong once.'},
    pass: 'The processor now guesses wrong once, not 9 times. The page also tried other numbers, and a list at another address.',
  },
};
