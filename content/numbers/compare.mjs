// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'compare',
  title: 'Compare signed and unsigned numbers',
  objective: 'Choose how a comparison reads the bits.',
  hex: true,
  intro: [
    'The instruction `sltu` compares two numbers and reads both as unsigned. An unsigned number is never negative.',
    'The name `slt` is short for set if less than. An `slt` asks the same question, but it reads both numbers as signed. A signed number can be negative. For `slt` a number is negative when its leftmost bit is 1.',
  ],
  program: asm`
.text
.globl _start
_start:
    # 8 is 1000 in bits
    li t0, 0x8000000000000000

    # Is the number less than 5?
    li t1, 5
    slt t2, t0, t1

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  whole: true,
  registers: ['t0', 't1', 't2'],
  question: {
    line: 9,
    text: 'Is the number in `t0` less than 5 for line 9?',
    choices: [
      {value: 'yes', label: 'Yes. Line 9 puts 1 in `t2`', right: true,
        head: 'You chose yes. Your guess is right.',
        text: 'The leftmost bit is 1, and `slt` reads signed numbers. So the number in `t0` is negative, and no signed number is lower.'},
      {value: 'no', label: 'No. Line 9 puts 0 in `t2`',
        mistake: 'A big hexadecimal number is a big positive number',
        head: 'You chose no, but the number is negative here.',
        text: 'The digit 8 is 1000 in bits, so the leftmost bit is 1. For `slt` the number in `t0` is negative, and no signed number is lower.'},
    ],
    none: {head: 'Yes, the number in `t0` is less than 5.', text: 'The leftmost bit is 1, and `slt` reads signed numbers. So the number in `t0` is negative, and no signed number is lower.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step. Each time, one line runs. How does the page write the number in `t0` in decimal?',
  why: [
    'The bits in `t0` have two meanings. Read as signed, the bits are the lowest number there is. Read as unsigned, the same bits are 9223372036854775808, a very large number. Line 9 chose the signed meaning.',
    'An `add` gives the same bits for signed and unsigned numbers. A comparison can give two different answers. So there are two instructions that compare, and you have to choose one.',
  ],
  tries: ['Change `slt` to `sltu` on line 9 and step through the program again. The bits stay the same. What is in `t2` now?'],
  takeaway: 'The bits do not say if a number is signed. Your choice of instruction does.',
  fix: {
    goal: ['The numbers in `t1` and `t2` are temperatures below and above zero. This program should put 1 in `t0` when the temperature in `t1` is the colder one, and 0 when it is not. Here `t1` is colder, but the program says 0.'],
    program: asm`
.text
.globl _start
_start:
    # Two temperatures
    li t1, -3
    li t2, 12

    # Is t1 colder than t2?
    sltu t0, t1, t2

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t1: -3, t2: 12, t0: 1},
    again: [
      {name: 'warmer', register: 't1', from: -3, to: 20, expect: {t1: 20, t2: 12, t0: 0}},
      {name: 'equal', register: 't1', from: -3, to: 12, expect: {t1: 12, t2: 12, t0: 0}},
      {name: 'both below', register: 't2', from: 12, to: -9, expect: {t1: -3, t2: -9, t0: 0}},
      {name: 'both above', register: 't1', from: -3, to: 4, expect: {t1: 4, t2: 12, t0: 1}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t1', 't2'], text: 'One of the temperatures has changed. Your program should only read the two temperatures.'},
      {phase: 'registers', regs: {t0: 0}, source: String.raw`\bs[lg]t\b`, text: 'Now the program asks if the second temperature is colder. Look at the order of the last two registers in the comparison.'},
      {phase: 'registers', regs: {t0: 0}, text: 'The program reads -3 as a very large number. The program needs a comparison that knows about negative numbers. Which comparison does?'},
      {phase: 'again', source: String.raw`\bsltu\b`, text: 'The program says 1 here, but only by luck. The page tried other temperatures. A temperature can be negative, and `sltu` never reads a number as negative.'},
      {phase: 'again', text: 'The program is right to say 1 here, but it is wrong for other temperatures. A 1 should come only when `t1` is colder. Compare the two registers.'},
    ],
    general: 'The answer in `t0` should be 1 or 0. The program needs the comparison that reads its two numbers as signed. Which comparison does?',
    solution: {change: [['sltu', 'slt']],
      why: 'Without the letter u at the end of the name, the instruction reads both numbers as signed.'},
    pass: 'The program now compares signed numbers, and it is right below zero too.',
  },
};
