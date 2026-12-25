// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'more-practice',
  title: 'The surprise at 0x80000000',
  objective: 'Optional. Find out why a large number comes out negative.',
  intro: [
    'A `lui` makes a number of 32 bits, and a register has 64. The `lui` fills the upper 32 bits of the register with copies of bit 31, the leftmost bit of its number. In 0x80000000 this bit is 1.',
  ],
  action: 'step',
  registers: ['t0', 't1', 't2'],
  hex: true,
  fix: {
    goal: ['This program should add 0x80000000, which is 2147483648, to the number in `t0` and leave the answer in `t2` at the end. The answer should be 2147483653 because `t0` holds 5. Instead `t2` holds -2147483643.'],
    program: asm`
.text
.globl _start
_start:
    li t0, 5

    # Put 0x80000000 in t1
    lui t1, 0x80000
    add t2, t0, t1

${ENDING}`,
    expect: {t2: 2147483653},
    again: [
      {name: 'other', register: 't0', from: 5, to: 352, expect: {t2: 2147484000}},
      {name: 'negative', register: 't0', from: 5, to: -2147483648, expect: {t2: 0}},
      {name: 'large', register: 't0', from: 5, to: 2147483648, expect: {t2: 4294967296}},
    ],
    hints: [
      {phase: 'registers', regs: {t2: -2147483643}, text: 'Look at `t1` in hexadecimal after the `lui` has run. The upper 32 bits are all 1 there, and they should be 0. Which two shifts can clear the upper half of a register?'},
      {phase: 'registers', regs: {t2: 5}, text: 'Nothing was added to the 5. Does `t1` hold 0x80000000 before the `add` runs?'},
      {phase: 'registers', regs: {t2: 2147483648}, text: 'The large number is right, but the 5 is not added.'},
      {phase: 'again', fails: ['large'], text: 'Nearly. The page also put 2147483648 in `t0` and there the answer needs more than 32 bits. Clear the upper half of `t1` and not of the answer.'},
      {phase: 'again', fails: ['large', 'negative'], text: 'Nearly. The page also put a negative number and a very large one in `t0` and there the answer was wrong. Change only what is in `t1` and let the `add` use all 64 bits.'},
      {phase: 'again', text: 'The answer is right for 5 only. The page put other numbers in `t0` and the answer did not follow. Let the program add to the number in `t0` itself.'},
    ],
    general: 'The upper 32 bits of `t1` have to be 0. You can move the bits out on the left and back again with zeros, or build the number from a smaller one.',
    solution: {change: [['lui t1, 0x80000', 'lui t1, 0x80000\n    slli t1, t1, 32\n    srli t1, t1, 32']],
      why: 'The first shift moves the upper half out of the register, and the `srli` fills that half with zeros.'},
    pass: 'The number is positive now. The page also tried other numbers, one of them negative and one very large.',
  },
};
