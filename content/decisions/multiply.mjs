// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'multiply',
  title: 'Multiply, and keep the whole answer',
  objective: 'Find the half of a product that does not fit.',
  hex: true,
  intro: [
    'Two numbers of 64 bits can make a product of 128 bits. That is too much for one register, so there is an instruction for each half.',
    'The instruction `mul` gives the lower half of the product. For the upper half there is `mulh` and it reads both numbers as signed.',
  ],
  program: asm`
.text
.globl _start
_start:
    # Two signed numbers
    li t0, -2
    li t1, 3

    # Both halves of the product
    mul t2, t0, t1
    mulh t3, t0, t1

${ENDING}`,
  action: 'step',
  registers: ['t0', 't1', 't2', 't3'],
  question: {
    line: 10,
    text: 'The product is -6. What does this line put in `t3` as its upper half?',
    choices: [
      {value: '0', label: '0',
        mistake: 'A small answer leaves the upper half empty',
        head: 'You chose 0, but it is -1.',
        text: 'That would be true for 6. The number -6 in 128 bits has ones all the way to the left. So the upper half is 64 ones, and that is -1.'},
      {value: '-1', label: '-1', right: true,
        head: 'You chose -1. That is right.',
        text: 'The number -6 in 128 bits has ones all the way to the left. So the upper half is 64 ones, and that is -1.'},
      {value: '-6', label: '-6',
        mistake: 'Both halves hold the answer',
        head: 'You chose -6, but it is -1.',
        text: 'Only the lower half is -6. In 128 bits that number has ones all the way to the left. So the upper half is 64 ones, and that is -1.'},
    ],
    none: {head: 'It is -1.', text: 'The number -6 in 128 bits has ones all the way to the left. So the upper half is 64 ones, and that is -1.'},
  },
  run: 'Choose Step until line 10 has run. Then read the two halves next to each other in hexadecimal.',
  why: [
    'The two halves belong together: first the 64 bits in `t3` and then those in `t2` as well. Together they are the number -6 in 128 bits.',
    'Most programs use only `mul` because their products are small enough for one register. The upper half tells you when one is not.',
    'For unsigned numbers the upper half comes from `mulhu` instead. The lower half is the same for both, as it is for a sum.',
  ],
  tries: ['Change -2 to 2 and step through it again. What does the upper half hold for a small positive product?'],
  takeaway: 'Use `mul` for the lower half of a product. The upper half depends on how you read the numbers.',
  fix: {
    goal: ['Both numbers are unsigned. This program should put the lower half of their product in `t2` and the upper half in `t3` as before. The upper half should be 9. The program says -1.'],
    program: asm`
.text
.globl _start
_start:
    # Two unsigned numbers
    li t0, 0xffffffffffffffff
    li t1, 10

    # Both halves of the product
    mul t2, t0, t1
    mulh t3, t0, t1

${ENDING}`,
    registers: ['t0', 't1', 't2', 't3'],
    expect: {t2: -10, t3: 9},
    again: [
      {name: 'small', register: 't0', from: -1, to: 7, expect: {t2: 70, t3: 0}},
      {name: 'large', register: 't1', from: 10, to: -1, expect: {t2: 1, t3: -2}},
      {name: 'middle', register: 't0', from: -1, to: 0x4000000000000000, expect: {t2: -0x8000000000000000, t3: 2}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t2'], text: 'The lower half in `t2` was right, and it has changed. Only the upper half needs a change.'},
      {phase: 'registers', regs: {t3: -1}, text: 'The program reads the bits in `t0` as -1. Line 10 needs the instruction that reads both numbers as unsigned. Which one is that?'},
      {phase: 'registers', regs: {t3: -10}, text: 'That is the lower half again. Line 10 needs another instruction for the upper half.'},
      {phase: 'again', source: String.raw`\bmulhsu\b`, text: 'This one reads its first number as signed and its second as unsigned. Both numbers are unsigned here.'},
      {phase: 'again', text: 'It is right for these two numbers only. The page tried others, and the upper half did not follow.'},
    ],
    general: 'Both numbers are unsigned. The lower half in `t2` is right, so look at the instruction on line 10. It makes the upper half.',
    pass: 'Both halves are right for unsigned numbers.',
  },
};
