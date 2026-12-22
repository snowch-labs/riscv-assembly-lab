// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'compare',
  title: 'Compare signed and unsigned numbers',
  objective: 'Choose how a comparison reads the bits.',
  hex: true,
  intro: [
    'In lesson {carry} you compared two numbers with `sltu` which reads both as unsigned.',
    'The instruction `slt` asks the same question, but it reads both as signed. For `slt` a number is negative when its leftmost bit is 1.',
  ],
  program: asm`
.text
.globl _start
_start:
    # 8 is 1000 in bits
    li t0, 0x8000000000000000

    # Is it less than 5?
    li t1, 5
    slt t2, t0, t1

${ENDING}`,
  action: 'step',
  registers: ['t0', 't1', 't2'],
  question: {
    line: 9,
    text: 'Is the number in `t0` less than 5 for this line?',
    choices: [
      {value: 'yes', label: 'Yes. It puts 1 in `t2`', right: true,
        head: 'You chose yes. That is right.',
        text: 'The leftmost bit is 1, and `slt` reads signed numbers. So this is a negative number, and the lowest one there is.'},
      {value: 'no', label: 'No. It puts 0 in `t2`',
        mistake: 'A big hexadecimal number is a big positive number',
        head: 'You chose no, but the number is negative here.',
        text: 'The digit 8 is 1000 in bits, so the leftmost bit is 1. For `slt` that is a negative number, and the lowest one there is.'},
    ],
    none: {head: 'Yes, it is less.', text: 'The leftmost bit is 1, and `slt` reads signed numbers. So this is a negative number, and the lowest one there is.'},
  },
  run: 'Choose Step until line 9 has run. Line 5 takes two steps, because its number is long. How does the page write the number in `t0` in decimal?',
  why: [
    'The bits in `t0` have two meanings. Signed, they are the lowest number there is. Unsigned, they are 9223372036854775808, a very large one. Line 9 chose the signed meaning.',
    'An `add` is the same for both, as you saw in lesson {wrap}. A comparison is not. So there are two of them, and you have to choose.',
  ],
  tries: ['Change `slt` to `sltu` on line 9 and step through it again. The bits stay the same. What is in `t2` now?'],
  takeaway: 'The bits do not say if a number is signed. Your choice of instruction does.',
  fix: {
    goal: ['The numbers in `t0` and `t1` are temperatures below and above zero. This program should put 1 in `t2` when the one in `t0` is colder, and 0 when it is not. Here it is colder, but the program says 0.'],
    program: asm`
.text
.globl _start
_start:
    # Two temperatures
    li t0, -3
    li t1, 12

    # Is the first one colder?
    sltu t2, t0, t1

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t0: -3, t1: 12, t2: 1},
    again: [
      {name: 'warmer', register: 't0', from: -3, to: 20, expect: {t0: 20, t1: 12, t2: 0}},
      {name: 'equal', register: 't0', from: -3, to: 12, expect: {t0: 12, t1: 12, t2: 0}},
      {name: 'both below', register: 't1', from: 12, to: -9, expect: {t0: -3, t1: -9, t2: 0}},
      {name: 'both above', register: 't0', from: -3, to: 4, expect: {t0: 4, t1: 12, t2: 1}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t0', 't1'], text: 'One of the temperatures has changed. They should only be read.'},
      {phase: 'registers', regs: {t2: 0}, source: String.raw`\bslt\b`, text: 'Now the program asks if the second temperature is colder. Look at the order of the registers.'},
      {phase: 'registers', regs: {t2: 0}, text: 'The program reads -3 as a very large number. Which comparison knows about negative numbers?'},
      {phase: 'again', source: String.raw`\bsltu\b`, text: 'It says 1 here, but only by luck. The page tried other temperatures. The numbers can be negative, and `sltu` does not know that.'},
      {phase: 'again', text: 'It says 1 here, but it is wrong for other temperatures. A 1 should come only when `t0` is colder. Compare the two registers.'},
    ],
    general: 'The answer in `t2` should be 1 or 0. Which comparison reads its two numbers as signed?',
    pass: 'The program now compares signed numbers, and it is right below zero too.',
  },
};
