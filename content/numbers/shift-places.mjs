// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'shift-places',
  title: 'Shift by a number in a register',
  objective: 'Optional. Take the number of places from a register, also for a negative number.',
  intro: [
    'Each shift of lesson {shift} has a partner that takes the number of places from a register. The partner has the same name with no i at the end, such as `sll` for `slli` here.',
    'An `sll` fills with zeros on the right, as an `slli` does. An `srl` fills with zeros on the left, and an `sra` with copies of the leftmost bit.',
  ],
  action: 'run',
  registers: ['t0', 't1', 't2', 't3'],
  fix: {
    goal: ['The register `t1` holds a number of places. This program should multiply the number in `t0` by 2 that many times, and also divide it by 2 that many times.', {list: [
      'Put the product in `t2` which is -768 here, because 3 places multiply by 8',
      'Put the quotient in `t3` which is -12 here',
      'Do not change `t0` or `t1`',
    ]}, 'The program gets 2305843009213693940 in `t3` instead.'],
    program: asm`
.text
.globl _start
_start:
    li t0, -96
    # The number of places
    li t1, 3

    slli t2, t0, 3
    srl t3, t0, t1

${ENDING}`,
    expect: {t0: -96, t1: 3, t2: -768, t3: -12},
    again: [
      {name: 'places', register: 't1', from: 3, to: 5, expect: {t0: -96, t1: 5, t2: -3072, t3: -3}},
      {name: 'positive', register: 't0', from: -96, to: 200, expect: {t0: 200, t1: 3, t2: 1600, t3: 25}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t0', 't1'], text: 'The number in `t0` or in `t1` has changed. Your program should only read them.'},
      {phase: 'registers', regs: {t3: '2305843009213693940'}, text: 'The quotient in `t3` is a very large positive number. The shift that made it fills the empty places on the left with zeros. Which shift copies the leftmost bit there?'},
      {phase: 'registers', regs: {t3: 0}, source: String.raw`^(?![^]*\n\s*[a-z]+\s+t3\s*,)`, text: 'Nothing is in `t3` yet. A second shift should divide the number and put the quotient there.'},
      {phase: 'registers', regs: {t2: 0}, source: String.raw`^(?![^]*\n\s*[a-z]+\s+t2\s*,)`, text: 'Nothing is in `t2` yet. A shift to the left should multiply the number and put the product there.'},
      {phase: 'registers', regs: {t3: -96}, text: 'The register `t3` holds -96, the same number as `t0` holds. Does the second shift move the bits of `t0` by the number of places in `t1` here?'},
      {phase: 'again', fails: ['places'], source: String.raw`\b(?:slli|srli|srai)\b`, text: 'Nearly. The page also put 5 in `t1` and a shift of your program has the 3 in its line. Use the shift that takes its number of places from a register.'},
      {phase: 'again', fails: ['places'], text: 'Nearly. The page also put 5 in `t1` and an answer stayed as for 3 places. Let both shifts take the number of places from that register.'},
      {phase: 'again', text: 'The answers are right for these numbers only. The page put other numbers in `t0` and `t1` too. Let both shifts read `t0` and take the places from `t1` each time.'},
    ],
    general: 'Both shifts should take the number of places from `t1` each time. A negative number keeps its sign only when copies of the leftmost bit fill the left.',
    solution: {change: [['    slli t2, t0, 3\n    srl t3, t0, t1', '    sll t2, t0, t1\n    sra t3, t0, t1']],
      why: 'An `sll` multiplies by 2 for each place, and an `sra` divides and keeps the sign.'},
    pass: 'Both shifts follow `t1` now, and the quotient keeps its sign. The page also tried 5 places and the number 200.',
  },
};
