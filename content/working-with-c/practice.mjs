// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';
import {ownComputer} from './own-computer.mjs';

// The lines of between do what the C code in the comment does and keep the calling convention.
// The page runs no C compiler and does not offer them as a compiler's output (CDG-203).
export default {
  id: 'more-practice',
  title: 'Three values in the right order',
  objective: 'Optional. Give a C function its values in the order of the C code.',
  intro: [
    'The function `between` gives 1 when a number lies between two limits, and 0 when it does not. The C code names its values in an order, and that order says which register gets which value.',
    'The lines of `between` do what the C code in the comment does and keep the calling convention. This page runs no C compiler.',
    ...ownComputer('between.c'),
  ],
  action: 'run',
  whole: true,
  registers: ['a0', 'a1', 'a2', 't1'],
  fix: {
    goal: ['The program asks whether 15 lies between 10 and 20. It does, so at the end `t1` should hold 1. Instead `t1` holds 0. Change the main program only.'],
    program: asm`
.text
.globl _start
_start:
    li a0, 10
    li a1, 20
    li a2, 15
    call between
    mv t1, a0

${ENDING}
# Does what this C does:
# long between(long x,
#   long lo, long hi)
# { return x >= lo
#   && x <= hi; }
between:
    slt a1, a0, a1
    slt a0, a2, a0
    or a0, a0, a1
    xori a0, a0, 1
    ret
`,
    expect: {t1: 1},
    again: [
      {name: 'above', register: 'a0', from: 15, to: 25, expect: {t1: 0}},
      {name: 'below', register: 'a1', from: 10, to: 16, expect: {t1: 0}},
    ],
    hints: [
      {phase: 'registers', source: String.raw`between:(?![^]*\bslt\s+a1\s*,\s*a0\s*,\s*a1\b)`, text: 'The lines of `between` stand for the C function. Leave them as they are, and change the main program.'},
      {phase: 'registers', regs: {t1: 0}, text: 'The C code names the number `x` first and the limits after it. Which register gets the first value, and which number is in it now?'},
      {phase: 'again', text: 'The answer is right for these numbers only. The page tried other numbers and the answer did not follow. Let `between` work out the answer each time.'},
    ],
    general: 'The first value of the C code goes in `a0` and the next ones follow in their order. Here the first value is the number to test.',
    solution: {change: [['    li a0, 10\n    li a1, 20\n    li a2, 15', '    li a0, 15\n    li a1, 10\n    li a2, 20']],
      why: 'The C code names the number first and the two limits after it, so the number goes in `a0` and the limits follow in order.'},
    pass: 'The values now stand in the order of the C code. The page also tried a number above the limits and one below them.',
  },
};
