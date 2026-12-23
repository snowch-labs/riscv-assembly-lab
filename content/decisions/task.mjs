// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'How many digits?',
  objective: 'Write a loop of your own.',
  intro: ['This time you write a whole loop. Everything you need is in lessons {branch}, {loop} and {divide}.'],
  action: 'run',
  registers: ['t0', 't1', 't2', 't3'],
  fix: {
    goal: ['How many digits does a number have when you write it in decimal? The number 4096 has four digits.', {list: [
      'The number in `t0` is unsigned. Do not change that number',
      'Put how many digits the number has in `t2`',
      'The number 0 has one digit',
    ]}, 'One way is to divide by 10 again and again. Each time, one digit goes away.'],
    program: asm`
.text
.globl _start
_start:
    # The number
    li t0, 4096

    # Your code here


${ENDING}`,
    expect: {t0: 4096, t2: 4},
    again: [
      {name: 'zero', register: 't0', from: 4096, to: 0, expect: {t0: 0, t2: 1}},
      {name: 'nine', register: 't0', from: 4096, to: 9, expect: {t0: 9, t2: 1}},
      {name: 'ten', register: 't0', from: 4096, to: 10, expect: {t0: 10, t2: 2}},
      {name: 'below', register: 't0', from: 4096, to: 99999, expect: {t0: 99999, t2: 5}},
      {name: 'above', register: 't0', from: 4096, to: 100000, expect: {t0: 100000, t2: 6}},
      {name: 'largest', register: 't0', from: 4096, to: -1, expect: {t0: -1, t2: 20}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. Does the number that you divide get smaller each time, and does the branch notice when nothing is left?'},
      {phase: 'registers', regs: {t0: 0, t2: 4}, text: 'The count is right, but the number in `t0` is gone. Copy the number first, and divide the copy.'},
      {phase: 'registers', regs: {t2: 0}, text: 'Nothing is in `t2` yet. Begin with a copy of the number, and a count in `t2` that starts at 0.'},
      {phase: 'registers', regs: {t2: 3}, text: 'Your count is one too few. The last digit to go is the 4 of 4096. Does your loop count that 4 before it ends?'},
      {phase: 'registers', regs: {t2: 5}, text: 'Your count is one too many. Look at the last time round. Is there still a digit left then?'},
      {phase: 'registers', regs: {t2: 1}, text: 'The count is 1 at the end. Did the loop run only once, or does the count start again each time round?'},
      {phase: 'registers', wrong: ['t0'], text: 'The number in `t0` has changed. Copy the number first, and work on the copy.'},
      {phase: 'start', text: 'Nearly. Your program works only if a register holds 0 before you put anything in it. On another computer that register may hold another number. Give the count its first number.'},
      {phase: 'again', fails: ['zero'], text: 'Nearly. The page also tried 0, and your program said that 0 has no digits. The number 0 has one digit. Where could the test stand, so that the loop always runs once?'},
      {phase: 'again', fails: ['largest'], text: 'Nearly. The page also tried the largest unsigned number, which has 20 digits. A division, or a branch that asks which number is less, may read that number as -1. Use the form of that instruction for unsigned numbers.'},
      {phase: 'again', fails: ['zero', 'largest'], text: 'Nearly. The page also tried 0, which has one digit. Where could the test stand, so that the loop always runs once?'},
      {phase: 'again', fails: ['nine', 'ten', 'below', 'above', 'zero', 'largest'], text: 'The answer 4 is right for 4096 only. The page tried other numbers, and the count did not follow. Let a loop count the digits.'},
      {phase: 'again', text: 'The count is right for 4096, but not for every number. Try 9, 10 and 99999 in place of 4096 yourself, and step through the loop.'},
    ],
    general: 'Copy the number. Then divide the copy by 10 and add 1 to the count, and go round again as long as something is left.',
    solution: {change: [['# Your code here', 'mv t1, t0\n    li t2, 0\n    li t3, 10\nloop:\n    divu t1, t1, t3\n    addi t2, t2, 1\n    bne t1, x0, loop']],
      why: 'Each round takes one digit away and counts that digit, and the test stands at the end, so that 0 has one digit too.'},
    pass: 'You wrote a loop yourself. The page also tried 0, and numbers with up to 20 digits.',
  },
};
