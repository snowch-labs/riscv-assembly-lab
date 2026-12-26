// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'words',
  title: 'Add numbers of 32 bits',
  objective: 'See what fills the other half of the register.',
  hex: true,
  intro: [
    'Many numbers in a computer take only 32 bits, half of a register. In C, the usual `int` takes 32 bits.',
    'The instruction `addw` adds the lower halves of two registers and makes an answer of 32 bits. The `w` stands for word, which means 32 bits here.',
  ],
  program: asm`
.text
.globl _start
_start:
    # The largest signed 32-bit
    # number, and 1
    li t0, 0x7fffffff
    li t1, 1

    # Add the lower halves
    addw t2, t0, t1

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  whole: true,
  registers: ['t0', 't1', 't2'],
  question: {
    line: 10,
    text: 'The answer of 32 bits is 0x80000000. What does the whole register `t2` hold after line 10?',
    choices: [
      {value: '0x00...', label: '0x0000000080000000',
        mistake: 'The unused upper half is filled with zeros',
        head: 'You chose 0x00..., but the upper half is all ones.',
        text: 'The leftmost of the 32 bits is a 1, because the digit 8 is 1000. The processor copies that bit into the whole upper half.'},
      {value: '0xff...', label: '0xffffffff80000000', right: true,
        head: 'You chose 0xff... and your guess is right.',
        text: 'The leftmost of the 32 bits is a 1, because the digit 8 is 1000. The processor copies that bit into the whole upper half.'},
      {value: '0x7f...', label: '0x7fffffff80000000',
        mistake: 'The upper half keeps something of the first number',
        head: 'You chose 0x7f..., but the upper half is all ones.',
        text: 'Nothing comes from `t0` into the upper half. The processor fills the upper half with copies of the leftmost of the 32 bits, and that bit is a 1.'},
    ],
    none: {head: 'The register holds 0xffffffff80000000.', text: 'The leftmost of the 32 bits is a 1, because the digit 8 is 1000. The processor copies that bit into the whole upper half.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step. Each time, one line runs. After line 10, compare the two halves of `t2` in hexadecimal.',
  why: [
    'As a signed number of 32 bits, 0x80000000 means -2147483648. The whole register means the same number now. The copies in the upper half are there to keep the value.',
    'So 1 more than the largest signed 32-bit number became the lowest signed 32-bit number. The sum wrapped, but at 32 bits and not at 64.',
    'Other instructions have a form with `w` as well. For example, `subw` subtracts and `addiw` adds a number that stands in the line.',
  ],
  tries: ['Take the `w` away from `addw` on line 10 and step through the program again. Which answer do you get now, and why does that answer fit?'],
  takeaway: 'An `addw` fills the upper half of the register with copies of the leftmost of its 32 bits.',
  fix: {
    goal: ['This program should subtract 1 from the lowest signed number of 32 bits, and keep to 32 bits. The answer in `t2` should be 0x7fffffff, but the program keeps more than 32 bits.'],
    program: asm`
.text
.globl _start
_start:
    # The lowest signed 32-bit
    # number, and 1
    li t0, -0x80000000
    li t1, 1

    # Take 1 away
    sub t2, t0, t1

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t2: 0x7fffffff},
    again: [
      {name: 'small', register: 't0', from: -0x80000000, to: 30, expect: {t2: 29}},
      {name: 'second', register: 't1', from: 1, to: 5, expect: {t2: 0x7ffffffb}},
      {name: 'upper', register: 't0', from: -0x80000000, to: 0x700000000, expect: {t2: -1}},
    ],
    hints: [
      {phase: 'registers', regs: {t2: -0x80000001}, text: 'The answer has more than 32 bits. The program needs the form of `sub` that keeps to 32. Which letter does the name of that form end with?'},
      {phase: 'registers', source: String.raw`\bsubw?\s+t2\s*,\s*t1\b`, text: 'The two numbers are the wrong way round. The number in the last register is the one that is taken away.'},
      {phase: 'registers', regs: {t2: -0x7fffffff}, text: 'Your answer is the sum of the two numbers. The program should subtract.'},
      {phase: 'again', fails: ['second'], text: 'The answer is right when 1 is taken away, but the page tried another number in `t1` as well. Use the register.'},
      {phase: 'again', text: 'The answer 0x7fffffff is right for these two numbers only. The page tried other numbers, and `t2` did not follow. Work the answer out from both registers.'},
    ],
    general: 'The answer should have 32 bits, with copies of its leftmost bit in the upper half. Which letter did the example have at the end of its instruction?',
    solution: {change: [['sub t2', 'subw t2']],
      why: 'The letter w at the end of the name makes the instruction work with 32 bits.'},
    pass: 'The answer wraps at 32 bits, and the upper half of the register holds copies of the leftmost of those 32 bits.',
  },
};
