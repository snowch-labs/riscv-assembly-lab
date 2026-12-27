// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'multiply',
  title: 'Multiply, and keep the whole answer',
  objective: 'Find the half of a product that does not fit.',
  hex: true,
  intro: [
    'Two numbers of 64 bits can make a product of 128 bits. One register is too small for 128 bits, so there is an instruction for each half.',
    'The name `mul` is short for multiply. A `mul` gives the lower half of the product. For the upper half there is `mulh` and the `h` stands for high. A `mulh` reads both numbers as signed, and a signed number can be negative.',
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
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2', 't3'],
  question: {
    line: 10,
    text: 'The product is -6. What does line 10 put in `t3` as the upper half?',
    choices: [
      {value: '0', label: '0',
        mistake: 'A small answer leaves the upper half empty',
        head: 'You chose 0, but the upper half is -1.',
        text: 'The upper half would be 0 for 6. The number -6 in 128 bits has ones all the way to the left. So the upper half is 64 ones, and 64 ones mean -1.'},
      {value: '-1', label: '-1', right: true,
        head: 'You chose -1. Your guess is right.',
        text: 'The number -6 in 128 bits has ones all the way to the left. So the upper half is 64 ones, and 64 ones mean -1.'},
      {value: '-6', label: '-6',
        mistake: 'Both halves hold the answer',
        head: 'You chose -6, but the upper half is -1.',
        text: 'Only the lower half is -6. In 128 bits that number has ones all the way to the left. So the upper half is 64 ones, and 64 ones mean -1.'},
    ],
    none: {head: 'The upper half is -1.', text: 'The number -6 in 128 bits has ones all the way to the left. So the upper half is 64 ones, and 64 ones mean -1.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step. Each time, one line runs. Then read the two halves next to each other in hexadecimal.',
  why: [
    'The two halves belong together: first the 64 bits in `t3` and then the 64 bits in `t2` as well. Together the two halves are the number -6 in 128 bits.',
    'Most programs use only `mul` because their products are small enough for one register. The upper half tells you when a product is too large for one register.',
    'For unsigned numbers the upper half comes from `mulhu` instead. The lower half is the same for signed and unsigned numbers.',
  ],
  tries: ['Change -2 to 2 and step through the program again. What does the upper half hold for a small positive product?'],
  takeaway: 'Use `mul` for the lower half of a product. The upper half depends on how you read the numbers.',
  fix: {
    goal: ['Both numbers are unsigned. This program should put the lower half of the product in `t2` and the upper half in `t3` as before. The upper half should be 9, but the program says -1.'],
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
      {phase: 'registers', regs: {t3: -1}, text: 'The program reads the bits in `t0` as -1. The upper half needs the instruction that reads both numbers as unsigned. Which instruction does?'},
      {phase: 'registers', regs: {t3: -10}, text: 'Your answer in `t3` is the lower half again. The upper half needs another instruction.'},
      {phase: 'again', source: String.raw`\bmulhsu\b`, text: 'The instruction `mulhsu` reads its first number as signed and its second number as unsigned. Both numbers are unsigned here.'},
      {phase: 'again', text: 'The answer is right for these two numbers only. The page tried other numbers, and the upper half did not follow.'},
    ],
    general: 'Both numbers are unsigned. The lower half in `t2` is right, so look at the instruction for the upper half.',
    solution: {change: [['mulh ', 'mulhu ']],
      why: 'The letter u at the end of the name makes the instruction read both numbers as unsigned.'},
    pass: 'Both halves are right for unsigned numbers.',
  },
};
