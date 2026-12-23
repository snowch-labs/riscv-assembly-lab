// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'negative',
  title: 'See how a negative number is stored',
  objective: 'Find the pattern of bits that means -5.',
  hex: true,
  intro: [
    'A register holds 64 bits and nothing else. A register has no place for a minus sign, so a negative number needs a pattern of bits.',
    'The pattern for -1 is 64 ones. In hexadecimal, that pattern is sixteen times the digit `f` because one `f` is four ones.',
  ],
  program: asm`
.text
.globl _start
_start:
    # A negative number
    li t0, -5

${ENDING}`,
  action: 'step',
  registers: ['t0'],
  question: {
    line: 5,
    text: 'What does the number in `t0` look like in hexadecimal?',
    choices: [
      {value: '0x80...05', label: '0x8000000000000005',
        mistake: 'One bit stores the minus sign, and the rest stores 5',
        head: 'You chose 0x80...05, but the pattern starts with ones.',
        text: 'No bit is only a sign. All 64 ones mean -1, and -5 is four less than -1. So the last digit is `b` where it was `f` before.'},
      {value: '0xff...fb', label: '0xfffffffffffffffb', right: true,
        head: 'You chose 0xff...fb. Your guess is right.',
        text: 'All 64 ones mean -1, and -5 is four less than -1. So the last digit is `b` where it was `f` before.'},
      {value: '0x00...fb', label: '0x00000000000000fb',
        mistake: 'Only the lowest bits change for a small negative number',
        head: 'You chose 0x00...fb, but all 64 bits take part.',
        text: 'This pattern means 251. A small negative number has ones all the way to the left. The number -5 is four less than -1, so only its last digit is not `f` here.'},
    ],
    none: {head: 'The number is 0xfffffffffffffffb.', text: 'All 64 ones mean -1, and -5 is four less than -1. So the last digit is `b` where it was `f` before.'},
  },
  run: 'Choose Step once, so that line 5 runs. Then look at the number in decimal and in hexadecimal.',
  why: [
    'The register holds the pattern 0xfffffffffffffffb. The page reads that pattern as -5. This way of storing negative numbers is called two\'s complement.',
    'The same bits can also mean a very large number without a sign, 18446744073709551611. The bits do not say which number you mean. The instructions that you choose decide.',
    'To make the negative of a number, turn every 0 into a 1 and every 1 into a 0, and then add 1. The instruction `not` turns every bit. From 5 a `not` makes -6, and adding 1 gives -5.',
  ],
  tries: ['Change -5 to -1 and look at the pattern. Then try -16. Which digits are not `f` now?'],
  takeaway: 'A negative number has no sign in the register. It is a pattern of bits that starts with a 1.',
  fix: {
    goal: ['This program should put the negative of `t0` in `t2` but the answer is one too low. The answer should be -9, but the program gives -10.'],
    program: asm`
.text
.globl _start
_start:
    # A number
    li t0, 9

    # The negative of t0
    not t2, t0

${ENDING}`,
    registers: ['t0', 't2'],
    expect: {t0: 9, t2: -9},
    again: [
      {name: 'large', register: 't0', from: 9, to: 300, expect: {t0: 300, t2: -300}},
      {name: 'negative', register: 't0', from: 9, to: -4, expect: {t0: -4, t2: 4}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t0'], text: 'The number in `t0` has changed. Your program should only read that number. Work on the copy in `t2` instead.'},
      {phase: 'registers', regs: {t2: -10}, source: String.raw`\baddi\b[^]*\bnot\b`, text: 'The `not` writes a new number in `t2` so the number from before is lost. Should you add 1 before the `not` or after it?'},
      {phase: 'registers', regs: {t2: -10}, text: 'Every bit is turned, and the answer is one too low. A negative needs one more step after `not` on a new line below the `not` line. What is that step?'},
      {phase: 'registers', regs: {t2: -11}, text: 'Now the answer is two too low. Before your change the answer was one too low, so the 1 has to go the other way.'},
      {phase: 'registers', regs: {t2: -8}, text: 'Now the answer is one too high. Was 1 added twice, or added before the bits were turned as well?'},
      {phase: 'again', text: 'The answer -9 is right for 9 only. The page put other numbers in `t0` and the answer did not follow. Work the answer out from `t0` itself.'},
    ],
    general: 'Two steps make a negative: turn every bit, and then add 1. Which of the two steps does the program do?',
    solution: {change: [['not t2, t0', 'not t2, t0\n    addi t2, t2, 1']],
      why: 'To make a negative, turn every bit and then add 1, and line 8 only turns the bits.'},
    pass: 'You turned every bit and then added 1. The same two steps turn a negative number into a positive one too.',
  },
};
