// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'divide',
  title: 'Divide, and keep what is left',
  objective: 'See which way a division rounds.',
  intro: [
    'A register holds whole numbers only. So a division gives two answers: how many times the second number fits, and what is left over.',
    'The instruction `div` gives the first of them, and `rem` gives the second. The name is short for remainder.',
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
  action: 'step',
  registers: ['t0', 't1', 't2', 't3'],
  question: {
    line: 9,
    text: 'With a point, -7 divided by 3 is about -2.33. What does this line put in `t2`?',
    choices: [
      {value: '-3', label: '-3',
        mistake: 'Division rounds down, as // does in Python',
        head: 'You chose -3, but it is -2.',
        text: 'A `div` leaves out what comes after the point. So it goes towards 0, and that is up for a negative number. Some languages go down instead.'},
      {value: '-2', label: '-2', right: true,
        head: 'You chose -2. That is right.',
        text: 'A `div` leaves out what comes after the point. So it goes towards 0, and -2.33 becomes -2.'},
      {value: '2', label: '2',
        mistake: 'A division forgets the sign',
        head: 'You chose 2, but it is -2.',
        text: 'A `div` reads signed numbers, so the answer has a sign. It leaves out only what comes after the point.'},
    ],
    none: {head: 'It is -2.', text: 'A `div` leaves out what comes after the point. So it goes towards 0, and -2.33 becomes -2.'},
  },
  run: 'Choose Step until line 10 has run.',
  why: [
    'The remainder is -1. You can check the two answers: 3 times -2 is -6, and -1 more is -7 again. This is always true.',
    'A shift with `srai` goes down instead. It makes -4 out of -7 when the bits move one place.',
    'For unsigned numbers there are `divu` and `remu` too.',
    'Dividing by 0 does not stop a RISC-V program. The answer of `div` is then -1, and the remainder is the first number. If that matters, test for 0 first.',
  ],
  tries: ['Change -7 to 7 and step through it again. Then change the 3 to 0. What do you get?'],
  takeaway: 'A signed division goes towards 0, and what is left has the sign of the first number.',
  fix: {
    goal: ['A film lasts 135 minutes. This program should put the whole hours in `t2` and the minutes that are left in `t3` too. That is 2 hours and 15 minutes. The number in `t0` should stay as it is.'],
    program: asm`
.text
.globl _start
_start:
    # Minutes, and one hour
    li t0, 135
    li t1, 60

    # Hours, and minutes left
    div t2, t0, t1
    rem t3, t0, t2

${ENDING}`,
    registers: ['t0', 't1', 't2', 't3'],
    expect: {t0: 135, t2: 2, t3: 15},
    again: [
      {name: 'long', register: 't0', from: 135, to: 200, expect: {t0: 200, t2: 3, t3: 20}},
      {name: 'short', register: 't0', from: 135, to: 45, expect: {t0: 45, t2: 0, t3: 45}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t0'], text: 'The minutes in `t0` have changed. They should only be read.'},
      {phase: 'registers', wrong: ['t2'], text: 'The 2 hours were right, and now they are not. Only the minutes need a change.'},
      {phase: 'registers', regs: {t3: 1}, text: 'That is what is left when you share 135 by 2. By which number should you share the minutes?'},
      {phase: 'registers', regs: {t3: 60}, text: 'That is what is left when you share 60 by 135. The two numbers are the wrong way round.'},
      {phase: 'again', text: 'It is right for 135 minutes only. The page tried other films, and the answer did not follow. Work both answers out from `t0` itself.'},
    ],
    general: 'The minutes that are left are the remainder when you share all the minutes by 60.',
    pass: 'Hours and minutes are right. The page also tried a longer film and a very short one.',
  },
};
