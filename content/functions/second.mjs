// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'ninth-value',
  title: 'A function with nine values',
  objective: 'Optional. Find a value that has no register left.',
  intro: [
    'The first eight values for a function go in `a0` to `a7` in order. There is no `a8` for a ninth value. By agreement the program stores it on the stack, at the address in `sp` when it calls the function.',
  ],
  action: 'step',
  whole: true,
  registers: ['a0', 'a7', 't0', 't1'],
  fix: {
    goal: ['The function `last_two` should add its eighth value and its ninth value. They are 80 and 90 here, so `t1` should hold 170 at the end. Instead `t1` holds 160.'],
    program: asm`
.data
ninth:
    .dword 90

.text
.globl _start
_start:
    # The eighth value
    li a7, 80
    # The ninth value
    addi sp, sp, -16
    la t0, ninth
    ld t0, 0(t0)
    sd t0, 0(sp)
    # t0 is free again
    li t0, 0
    call last_two
    addi sp, sp, 16
    mv t1, a0

${ENDING}
last_two:
    mv t0, a7
    add a0, a7, t0
    ret
`,
    expect: {t1: 170},
    again: [
      {name: 'eighth', register: 'a7', from: 80, to: 5, expect: {t1: 95}},
      {name: 'ninth', set: {ninth: [11]}, expect: {t1: 91}},
    ],
    hints: [
      {phase: 'build', text: 'The assembler stopped. A load needs a register, a comma, a number and then a register in round brackets.'},
      {phase: 'crash', text: 'The program broke off. Which register holds the address of the stack, and is it the same after the function as before?'},
      {phase: 'registers', source: String.raw`\bld\s+\w+\s*,\s*-?[1-9]\d*\(sp\)`, text: 'The load reads another place on the stack. The program stored the 90 exactly at the address in `sp` before the call.'},
      {phase: 'registers', regs: {t1: 160}, text: 'The function adds the 80 two times. The ninth value is not in a register but on the stack. Which instruction gets a number from memory?'},
      {phase: 'registers', regs: {t1: 80}, text: 'Only the 80 is in the sum. The register that should hold the ninth value holds 0. Load the value from the stack to that register.'},
      {phase: 'again', text: 'The sum is right for 80 and 90 only. The page tried other values and the sum did not follow. Let the function load the ninth value from the stack.'},
    ],
    general: 'The function finds the eighth value in `a7` and the ninth value in memory, at the address in `sp` when the function begins.',
    solution: {change: [['mv t0, a7', 'ld t0, 0(sp)']],
      why: 'The program stored the ninth value at the address in `sp` and the function does not change `sp` before it loads.'},
    pass: 'The function finds a value that has no register. The page also tried other values.',
  },
};
