// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'signed-unsigned',
  title: 'A signed number times an unsigned one',
  objective: 'Optional. Find the upper half when only one of two numbers is signed.',
  hex: true,
  intro: [
    'Lesson {multiply} has `mulh` for two signed numbers and `mulhu` for two unsigned numbers. A third instruction `mulhsu` reads its first number as signed and its second as unsigned.',
  ],
  action: 'run',
  registers: ['t0', 't1', 't2', 't3'],
  fix: {
    goal: ['The number in `t0` is signed and the number in `t1` is unsigned. This program should put the lower half of their product in `t2` and the upper half in `t3` at the end. The upper half should be -2, but the program says -3.'],
    program: asm`
.text
.globl _start
_start:
    # Signed
    li t0, -2
    # Unsigned
    li t1, 0xffffffffffffffff

    mul t2, t0, t1
    mulhu t3, t0, t1

${ENDING}`,
    expect: {t2: 2, t3: -2},
    again: [
      {name: 'other', register: 't0', from: -2, to: -7, expect: {t2: 7, t3: -7}},
      {name: 'positive', register: 't0', from: -2, to: 5, expect: {t2: -5, t3: 4}},
      {name: 'small', register: 't1', from: -1, to: 10, expect: {t2: -20, t3: -1}},
    ],
    hints: [
      {phase: 'registers', regs: {t3: -3}, source: String.raw`\bmulhu\s+t3\b`, text: 'A `mulhu` reads both numbers as unsigned, so the -2 in `t0` counts as a very large number. Which instruction reads only its second number as unsigned?'},
      {phase: 'registers', regs: {t3: 0}, source: String.raw`\bmulh\s+t3\b`, text: 'A `mulh` reads both numbers as signed, so all the 1 bits in `t1` count as -1. And -2 times -1 fits in the lower half. Which instruction reads only its second number as unsigned?'},
      {phase: 'registers', source: String.raw`\bmulhsu\s+\w+\s*,\s*t1\s*,\s*t0\b`, text: 'A `mulhsu` reads its first number as signed. Which of the two registers holds the signed number?'},
      {phase: 'again', text: 'The answer is right for these two numbers only. The page tried other numbers, and the upper half did not follow.'},
    ],
    general: 'Only the number in `t0` can be negative. The instruction for the upper half has to read `t0` as signed and `t1` as unsigned.',
    solution: {change: [['mulhu t3, t0, t1', 'mulhsu t3, t0, t1']],
      why: 'A `mulhsu` reads its first number as signed and its second as unsigned, as the two numbers are.'},
    pass: 'The upper half is right now. The page also tried other numbers in both registers.',
  },
};
