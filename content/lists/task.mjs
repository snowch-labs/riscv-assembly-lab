// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

// A loop that makes one round more than its count, unless the count went down once before the loop.
const ONCE = String.raw`^(?![^]*\bt1\s*,\s*t1\s*,\s*-1\b[^]*\bt1\s*,\s*t1\s*,\s*-1\b)[^]*\b(?:bge\s+t1\s*,\s*(?:x0|zero)|bgez\s+t1)\b`, ONCE_TEXT = 'The branch still jumps back when `t1` is 0 and no number is left. So the last round loads from a place after the list. Which branch goes on only while `t1` is above 0?';

export default {
  id: 'task',
  title: 'The largest number in a list',
  objective: 'Write a loop that goes through a list.',
  intro: ['A list and its length are given, and you write the loop. Everything you need is in lessons {branch} and {walk}.'],
  action: 'run',
  registers: ['t0', 't1', 't2', 't3'],
  memory: true,
  whole: true,
  fix: {
    goal: ['Find the largest number in the list.', {list: [
      'The address of the list is in `t0`',
      'The length of the list is in `t1` and is at least 1',
      'Put the largest number in `t2`',
    ]}, 'The numbers are signed, so all of them can be below 0.'],
    program: asm`
.data
list:
    .dword 12, 45, 7, 30

.text
.globl _start
_start:
    la t0, list
    li t1, 4

    # Your code here


${ENDING}`,
    expect: {t2: 45},
    again: [
      {name: 'negative', set: {list: [-5, -9, -2, -7]}, expect: {t2: -2}},
      {name: 'mixed', set: {list: [-3, 8, -20, 5]}, expect: {t2: 8}},
      {name: 'first', set: {list: [80, 3, 21, 60]}, expect: {t2: 80}},
      {name: 'last', set: {list: [1, 3, 21, 60]}, expect: {t2: 60}},
      {name: 'one', register: 't1', from: 4, to: 1, expect: {t2: 12}},
      {name: 'moved', address: 0x40000, expect: {t2: 45}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. Does the count in `t1` go down in each round, and does the branch stop jumping back when no number is left?'},
      {phase: 'crash', source: String.raw`^(?![^]*\bt1\s*,\s*t1\s*,\s*-)`, text: 'The loop went round until the address in `t0` had left the memory of the program. The count in `t1` can go down by 1 in each round and end the loop in time.'},
      {phase: 'crash', text: 'The program loaded from an address where it has no memory. Step through the first rounds and look at the address in `t0` before each `ld` runs.'},
      {phase: 'registers', regs: {t2: 0}, text: 'Nothing is in `t2` yet. A good start is the first number of the list, because it is the largest that you have seen so far.'},
      {phase: 'registers', regs: {t2: 7}, text: 'You found the smallest number. Look at the branch: when should a new number take the place of the one in `t2` here?'},
      {phase: 'registers', regs: {t2: 30}, text: 'The 30 is the last number of the list. Your program copies every number to `t2` without a test, or the test lets a smaller one through.'},
      {phase: 'registers', source: String.raw`^(?![^]*\bmv\s+t2\b)(?=[^]*\baddi\s+t0\s*,\s*t0\s*,\s*8\b)[^]*\bb\w+\s`, regs: {t2: 12}, text: 'The 12 is the first number of the list, and `t2` still holds the 12 at the end. When a larger number comes, `t2` has to change. In an `mv` the first register is the one that changes.'},
      {phase: 'registers', regs: {t2: 12}, text: 'The 12 is the first number of the list. Did the loop go on to the other numbers, and did the address in `t0` move on by 8?'},
      {phase: 'registers', regs: {t2: 94}, text: 'The number 94 is the sum of the whole list. Compare each number with `t2` and do not add it.'},
      {phase: 'registers', source: ONCE, text: ONCE_TEXT},
      {phase: 'registers', source: String.raw`\baddi\s+t0\s*,\s*t0\s*,\s*8\b[^]*\bld\b[^]*\bb\w+\b`, text: 'Your loop moves the address on before it loads, so the last round loads from a place after the list. How many rounds are left when `t0` already points to the second number?'},
      {phase: 'start', text: 'Nearly. Your program works only if `t2` holds 0 before you put anything there. Load the first number of the list to `t2` before the loop.'},
      {phase: 'again', source: ONCE, text: ONCE_TEXT},
      {phase: 'again', fails: ['negative'], text: 'Nearly. The page also tried a list with only numbers below 0, and your program gave a number that is not in the list. What should `t2` hold before the loop begins? A signed number also needs a signed branch.'},
      {phase: 'again', fails: ['mixed'], text: 'Nearly. The page also tried a list with numbers above and below 0, and your program took one below 0. Which form of the branch reads both numbers as signed?'},
      {phase: 'again', fails: ['last', 'one'], text: 'Nearly. The page also tried a list with its largest number at the end, and your program did not see that number. Does your loop run as often as `t1` says?'},
      {phase: 'again', fails: ['last'], text: 'Nearly. The page also tried a list with its largest number at the end, and your program did not see that number. Does your loop run often enough?'},
      {phase: 'again', fails: ['first'], text: 'Nearly. The page also tried a list with its largest number at the start, and your program did not see that number. Which number does your first `ld` get?'},
      {phase: 'again', fails: ['one'], text: 'Nearly. The page also tried a count of 1, and your program looked at more numbers than that. Let the count in `t1` end the loop. Does your loop also stop in time when only one number is there?'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Use the address in `t0` and do not type one.'},
      {phase: 'again', text: 'The 45 is right for this list only. The page tried other lists, and `t2` did not follow. Let a loop look at each number.'},
    ],
    general: 'Load the first number to `t2` before the loop. In the loop, load a number, compare it with `t2` and copy it there if it is larger. Then move on by 8.',
    solution: {change: [['# Your code here', 'ld t2, 0(t0)\nloop:\n    ld t3, 0(t0)\n    bge t2, t3, next\n    mv t2, t3\nnext:\n    addi t0, t0, 8\n    addi t1, t1, -1\n    bne t1, x0, loop']],
      why: 'The register `t2` always holds the largest number so far, and the branch jumps over the copy when the new number is not larger.'},
    pass: 'You wrote a loop that goes through a list. The page also tried lists with only negative numbers, and a list with one number.',
  },
};
