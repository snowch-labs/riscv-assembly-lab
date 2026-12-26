// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'A program in three files',
  objective: 'Write a function in a file of its own, and give its name to the program.',
  intro: ['This program is in three files. The main file holds the start, and the file `marks.s` holds a list of numbers. You write the function `spread` in its own file.'],
  action: 'run',
  registers: ['t1'],
  whole: true,
  fix: {
    goal: ['Write the function `spread` in the file `spread.s` here:', {list: [
      'It gets the address of a list in `a0`',
      'It gets how many numbers the list has in `a1`',
      'It leaves in `a0` the largest number of the list less the smallest',
      'The file `spread.s` gives the name `spread` to the other files',
    ]}, 'The list holds 14, 3, 27, 9 and 20. The largest is 27 and the smallest 3, so at the end `t1` should hold 24.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    la a0, marks
    li a1, 5
    call spread
    mv t1, a0
${ENDING}#file marks.s
.data
.globl marks
marks:
    .dword 14, 3, 27, 9, 20
#file spread.s
.text
spread:
    # Your code here

    ret
`,
    expect: {t1: 24},
    again: [
      {name: 'same', set: {marks: [5, 5, 5, 5, 5]}, expect: {t1: 0}},
      {name: 'below', set: {marks: [-8, 2, 30, 1, 0]}, expect: {t1: 38}},
      {name: 'first', set: {marks: [40, 1, 2, 3, 4]}, expect: {t1: 39}},
      {name: 'largest last', set: {marks: [6, 2, 4, 3, 50]}, expect: {t1: 48}},
      {name: 'smallest last', set: {marks: [6, 9, 4, 8, -10]}, expect: {t1: 19}},
      {name: 'all below 0', set: {marks: [-7, -2, -9, -4, -5]}, expect: {t1: 7}},
    ],
    hints: [
      {phase: 'build', message: "undefined reference to `spread'", text: 'The files could not be joined, because no file gives the name `spread` to `main.s` yet. The file `spread.s` needs a line `.globl` with that name.'},
      {phase: 'endless', text: 'The program goes round and round. Does each round of your loop count `a1` down, and does the loop stop when it reaches 0?'},
      {phase: 'crash', text: 'The program broke off. Does your loop stop after `a1` numbers, and does it go 8 bytes further on in each round?'},
      {phase: 'registers', source: String.raw`spread:\s*(?:#[^\n]*\s*)*ret\b`, text: 'The function `spread` is still empty, so `a0` still holds the address of the list. Keep the largest and the smallest number in two t registers, and go through the list with a loop.'},
      {phase: 'registers', regs: {t1: 27}, text: 'The answer is 27, the largest number. So the function took 0 away, or nothing. Start the smallest with the first number of the list, and take it away at the end.'},
      {phase: 'registers', regs: {t1: -24}, text: 'The answer is the right size but below 0. Take the smallest number away from the largest, and not the other way round.'},
      {phase: 'again', fails: ['first'], text: 'Nearly. The page tried a list whose first number is the largest, and the answer was wrong. Start both the largest and the smallest with the first number of the list.'},
      {phase: 'again', fails: ['largest last', 'smallest last'], text: 'Nearly. The page tried lists whose last number is the largest or the smallest, and the answer was wrong. Does your loop go through all `a1` numbers?'},
      {phase: 'again', fails: ['all below 0'], text: 'Nearly. The page tried a list of numbers that are all below 0, and the answer was wrong. Start the largest with the first number of the list, and not with 0.'},
      {phase: 'again', fails: ['below'], text: 'Nearly. The page tried a list with a number below 0, and the answer was wrong. Start the smallest with a number of the list, and not with 0.'},
      {phase: 'again', text: 'The answer is right for this list only. The page tried other lists and the answer did not follow. Let the function read the numbers in memory each time.'},
    ],
    general: 'Load the first number into two t registers, for the largest and the smallest. Then go through the list with a loop and keep each number that is larger or smaller. At the end put the largest less the smallest in `a0` there. The file also needs a line `.globl` for the function.',
    solution: {change: [['.text\nspread:\n    # Your code here\n\n', `.text
.globl spread
spread:
    ld t0, 0(a0)
    mv t1, t0
next:
    beq a1, x0, done
    ld t2, 0(a0)
    bge t0, t2, small
    mv t0, t2
small:
    bge t2, t1, on
    mv t1, t2
on:
    addi a0, a0, 8
    addi a1, a1, -1
    j next
done:
    sub a0, t0, t1
`]],
      why: 'The loop keeps the largest and the smallest number in two registers, and the line `.globl` gives the name to the main file.'},
    pass: 'Your function is in a file of its own, and the program found it by its name. The page also tried other lists.',
  },
};
