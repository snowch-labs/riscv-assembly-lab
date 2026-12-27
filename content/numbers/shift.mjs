// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'shift',
  title: 'Move the bits, and divide',
  objective: 'See what a shift does to a negative number.',
  hex: true,
  intro: [
    'A shift moves all the bits of a number to the left or to the right. The name `srli` is short for shift right logical. An `srli` moves the bits right, and logical means that zeros fill the empty places on the left.',
    'In decimal, moving the digits of 800 one place right gives 80, a tenth. Bits count in twos, so one place right gives a half. Two places give a quarter: from 8 you get 2.',
  ],
  program: asm`
.text
.globl _start
_start:
    # A negative number
    li t0, -8

    # Move the bits right by 2
    srli t1, t0, 2

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  question: {
    line: 8,
    text: 'What does line 8 put in `t1`?',
    choices: [
      {value: 'a quarter', label: 'A quarter of -8, which is -2',
        mistake: 'Shifting right always divides, whatever the sign',
        head: 'You chose a quarter, but the answer is a very large number.',
        text: 'The two empty places on the left get zeros. A negative number starts with a 1, so the answer is not negative any more.'},
      {value: 'a very large number', label: 'A very large number', right: true,
        head: 'You chose a very large number. Your guess is right.',
        text: 'The two empty places on the left get zeros. A negative number starts with a 1, so the answer is not negative any more.'},
      {value: '2', label: '2',
        mistake: 'A shift works on the number without its sign',
        head: 'You chose 2, but the answer is a very large number.',
        text: 'There is no sign to leave out. All 64 bits move, and most of them are ones here. The two empty places on the left get zeros.'},
    ],
    none: {head: 'The answer is a very large number.', text: 'The two empty places on the left get zeros. A negative number starts with a 1, so the answer is not negative any more.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step two times. Compare the first digits of the two numbers in hexadecimal.',
  why: [
    'The pattern began with ffff and now it begins with 3fff. The digit 3 is 0011. The two zeros came in from the left.',
    'For a signed number there is `srai` and it fills the empty places with copies of the leftmost bit. So a negative number stays negative, and -8 gives -2. The name `srai` is short for shift right arithmetic, and arithmetic means that the sign of the number stays.',
    'In `srli` and `srai` the last letter stands for immediate, because the number of places stands in the line. To the left there is only `slli` which is short for shift left logical. Each place makes a number twice as large.',
  ],
  tries: ['Change -8 to 8 and step through the program again. Then change `srli` to `slli` and look at what four times 8 is.'],
  takeaway: 'Use `srli` for unsigned numbers and `srai` for signed numbers.',
  fix: {
    goal: ['The number in `t0` is signed. This program should put an eighth of that number in `t2` with the right sign. For -40 the answer should be -5.'],
    program: asm`
.text
.globl _start
_start:
    # A signed number
    li t0, -40

    # An eighth of the number
    srli t2, t0, 3

${ENDING}`,
    registers: ['t0', 't2'],
    expect: {t2: -5},
    again: [
      {name: 'positive', register: 't0', from: -40, to: 16, expect: {t2: 2}},
      {name: 'negative', register: 't0', from: -40, to: -800, expect: {t2: -100}},
    ],
    hints: [
      {phase: 'registers', regs: {t2: 0}, text: 'Nothing is in `t2` yet. Put the answer in that register.'},
      {phase: 'registers', regs: {t2: -320}, text: 'Your answer is 8 times the number. The bits moved to the left.'},
      {phase: 'registers', regs: {t2: -10}, text: 'Your answer is a quarter of the number. Each place halves the number once. How many halves make an eighth?'},
      {phase: 'registers', regs: {t2: -20}, text: 'Your answer is a half of the number. Each place halves the number once. How many halves make an eighth?'},
      {phase: 'registers', source: String.raw`\bsrai?\b`, text: 'Each place halves the number once. How many halves make an eighth?'},
      {phase: 'registers', regs: {t2: 5}, text: 'The size is right, but the sign is lost.'},
      {phase: 'again', text: 'The answer -5 is right for -40 only. The page tried other numbers, and `t2` did not follow. Work the answer out from `t0` itself.'},
    ],
    general: 'The answer is very large, because zeros came in from the left. The program needs the shift that brings in copies of the leftmost bit. Which shift does?',
    solution: {change: [['srli', 'srai']],
      why: 'The shift `srai` brings in copies of the leftmost bit, so a negative number stays negative.'},
    pass: 'The sign is safe, and the number is divided by 8.',
  },
};
