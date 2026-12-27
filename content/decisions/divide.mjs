// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'divide',
  title: 'Divide, and keep what is left',
  objective: 'See which way a division rounds.',
  intro: [
    'A register holds whole numbers only. So a division gives two answers: how many times the second number fits, and what is left over.',
    'The instruction `div` gives how many times, and `rem` gives what is left over. The name `div` is short for divide, and `rem` for remainder.',
  ],
  program: asm`
.text
.globl _start
_start:
    # Share -7 by 3
    li t0, -7
    li t1, 3

    # How many, and what is left
    div t2, t0, t1
    rem t3, t0, t1

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2', 't3'],
  question: {
    line: 9,
    text: 'As a decimal number, -7 divided by 3 is about -2.33. What does line 9 put in `t2`?',
    choices: [
      {value: '-3', label: '-3',
        mistake: 'Division rounds down, as // does in Python',
        head: 'You chose -3, but the answer is -2.',
        text: 'A `div` leaves out the digits after the decimal point. So the answer is rounded towards 0, and for a negative number that means up. In some languages the answer is rounded down instead.'},
      {value: '-2', label: '-2', right: true,
        head: 'You chose -2. Your guess is right.',
        text: 'A `div` leaves out the digits after the decimal point. So the answer is rounded towards 0, and -2.33 becomes -2.'},
      {value: '2', label: '2',
        mistake: 'A division forgets the sign',
        head: 'You chose 2, but the answer is -2.',
        text: 'A `div` reads signed numbers, so the answer has a sign. A `div` leaves out only the digits after the decimal point.'},
    ],
    none: {head: 'The answer is -2.', text: 'A `div` leaves out the digits after the decimal point. So the answer is rounded towards 0, and -2.33 becomes -2.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step. Each time, one line runs. Which line gives how many, and which line gives what is left?',
  why: [
    'The remainder is -1. You can check the two answers: 3 times -2 is -6, and -1 more is -7 again. The same check works for every division.',
    'A shift with `srai` rounds down instead. It makes -4 out of -7 when the bits move one place.',
    'For unsigned numbers there are `divu` and `remu` too.',
    'Dividing by 0 does not stop a RISC-V program. The answer of `div` is then -1, and the remainder is the first number. If your program could divide by 0, test for 0 first.',
  ],
  tries: ['Change -7 to 7 and step through the program again. Then change the 3 to 0. What do you get?'],
  takeaway: 'A signed division rounds towards 0, and the remainder has the sign of the first number.',
  fix: {
    goal: ['A film lasts 135 minutes. This program should put the whole hours in `t3` and the minutes that are left in `t4` too. The answer should be 2 hours and 15 minutes. The number in `t1` should stay as it is.'],
    program: asm`
.text
.globl _start
_start:
    # Minutes, and one hour
    li t1, 135
    li t2, 60

    # Hours, and minutes left
    div t3, t1, t2
    rem t4, t1, t3

${ENDING}`,
    registers: ['t1', 't2', 't3', 't4'],
    expect: {t1: 135, t3: 2, t4: 15},
    again: [
      {name: 'long', register: 't1', from: 135, to: 200, expect: {t1: 200, t3: 3, t4: 20}},
      {name: 'short', register: 't1', from: 135, to: 45, expect: {t1: 45, t3: 0, t4: 45}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t1'], text: 'The minutes in `t1` have changed. Your program should only read those minutes.'},
      {phase: 'registers', wrong: ['t3'], text: 'The 2 hours in `t3` were right, and now `t3` holds another number. Only the minutes need a change.'},
      {phase: 'registers', regs: {t4: 1}, text: 'Your answer is what is left when you share 135 by 2. The `rem` should share the minutes by another number. Which register holds that number?'},
      {phase: 'registers', regs: {t4: 60}, text: 'Your answer is what is left when you share 60 by 135. The last two registers of the `rem` are the wrong way round.'},
      {phase: 'again', text: 'The answer is right for 135 minutes only. The page tried other films, and the answer did not follow. Work both answers out from `t1` itself.'},
    ],
    general: 'The minutes that are left are the remainder when you share all the minutes by 60. The `rem` works out that remainder.',
    solution: {change: [['t4, t1, t3', 't4, t1, t2']],
      why: 'The minutes that are left come from dividing by the 60 in `t2` and not by the number of hours.'},
    pass: 'Hours and minutes are right. The page also tried a longer film and a very short one.',
  },
};
