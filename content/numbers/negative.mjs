// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'negative',
  title: 'See how a negative number is stored',
  objective: 'Find the pattern of bits that means -5.',
  hex: true,
  intro: [
    'A register holds 64 bits and nothing else. There is no place in it for a minus sign, so a negative number needs a pattern of bits.',
    'The pattern for -1 is 64 ones. In hexadecimal that is sixteen times the digit `f` because one `f` is four ones.',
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
        text: 'No bit is only a sign. All 64 ones mean -1, and -5 is four less than that. So the last digit is `b` where it was `f` before.'},
      {value: '0xff...fb', label: '0xfffffffffffffffb', right: true,
        head: 'You chose 0xff...fb. That is right.',
        text: 'All 64 ones mean -1, and -5 is four less than that. So the last digit is `b` where it was `f` before.'},
      {value: '0x00...fb', label: '0x00000000000000fb',
        mistake: 'Only the lowest bits change for a small negative number',
        head: 'You chose 0x00...fb, but all 64 bits take part.',
        text: 'This pattern means 251. A small negative number has ones all the way to the left. The number -5 is four less than -1, so only its last digit is not `f` here.'},
    ],
    none: {head: 'It is 0xfffffffffffffffb.', text: 'All 64 ones mean -1, and -5 is four less than that. So the last digit is `b` where it was `f` before.'},
  },
  run: 'Choose Step once, so that line 5 runs. Then look at both ways of writing the number.',
  why: [
    'The register holds the pattern 0xfffffffffffffffb. The page reads it as -5. This way of storing negative numbers is called two\'s complement.',
    'The same bits can also mean a very large number without a sign, 18446744073709551611. The bits do not say which one you mean. The instructions that you choose do.',
    'To make the negative of a number, turn every 0 into a 1 and every 1 into a 0, and then add 1. The instruction `not` turns them all. From 5 it makes -6, and one more is -5.',
  ],
  tries: ['Change -5 to -1 and look at the pattern. Then try -16. Which digits are not `f` now?'],
  takeaway: 'A negative number has no sign in the register. It is a pattern of bits that starts with a 1.',
  fix: {
    goal: ['This program should put the negative of `t0` in `t2` but the answer is one too low. It is -10, and it should be -9.'],
    program: asm`
.text
.globl _start
_start:
    # A number
    li t0, 9

    # Its negative
    not t2, t0

${ENDING}`,
    registers: ['t0', 't2'],
    expect: {t0: 9, t2: -9},
    again: [
      {name: 'large', register: 't0', from: 9, to: 300, expect: {t0: 300, t2: -300}},
      {name: 'negative', register: 't0', from: 9, to: -4, expect: {t0: -4, t2: 4}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t0'], text: 'The number in `t0` has changed. It should only be read. Work on the copy in `t2` instead.'},
      {phase: 'registers', regs: {t2: -10}, source: String.raw`\baddi\b[^]*\bnot\b`, text: 'The `not` writes a new number in `t2` so what you put there before it is lost. In which order do the two things have to happen?'},
      {phase: 'registers', regs: {t2: -10}, text: 'Every bit is turned, and the answer is one too low. A negative needs one more step after `not` on a new line below line 8. What is that step?'},
      {phase: 'registers', regs: {t2: -11}, text: 'Now the answer is two too low. It was one too low before, so the 1 has to go the other way.'},
      {phase: 'registers', regs: {t2: -8}, text: 'Now the answer is one too high. Was 1 added twice, or added before the bits were turned as well?'},
      {phase: 'again', text: 'The answer -9 is right for 9 only. The page put other numbers in `t0` and the answer did not follow. Work it out from `t0` itself.'},
    ],
    general: 'Two things make a negative: turn every bit, and then add 1. Which of them does the program do?',
    pass: 'You turned every bit and then added 1. It works from negative to positive too.',
  },
};
