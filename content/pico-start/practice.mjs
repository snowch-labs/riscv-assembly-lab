// SPDX-License-Identifier: MIT
// More practice: a list in flash is copied to SRAM, where its numbers can change. A part of a program kept at one
// address and used at another, as a board's start-up code does with the data of a C program.
import {asm} from '../system.mjs';
import {ENDS} from '../pico/setup.mjs';

export default {
  id: 'practice',
  title: 'A copy in SRAM',
  objective: 'Copy a list from flash to SRAM, and change the copy there.',
  intro: ['The data of a program are in flash, where no store can change them. A program that needs to change its data copies them to SRAM first, and works on the copy.'],
  action: 'run',
  registers: ['t0', 't1', 'a0'],
  hex: true,
  fix: {
    goal: [
      'The list `prices` has 4 words, in flash. The program should double each price, and then put the sum of the doubled prices in `a0` at the end.',
      'It stops at its first store. Copy the list to SRAM from 0x20000000, double the prices there, and add them up from there. The page also tries other prices.',
    ],
    program: asm`
.data
.balign 4
prices: .word 120, 45, 300, 8
.text
.globl _start
_start:
    la t0, prices
    li t1, 4
raise:
    lw t2, 0(t0)
    slli t2, t2, 1
    sw t2, 0(t0)
    addi t0, t0, 4
    addi t1, t1, -1
    bne t1, x0, raise
    la t0, prices
    li t1, 4
    li a0, 0
sum:
    lw t2, 0(t0)
    add a0, a0, t2
    addi t0, t0, 4
    addi t1, t1, -1
    bne t1, x0, sum
stop:
    j stop
`,
    expect: {a0: 946},
    again: [{name: 'first', register: 't2', from: 120, to: 1000, expect: {a0: 2706}}],
    hints: [
      {phase: 'crash', source: String.raw`^(?![^]*0x2000)`, text: 'The store in the first loop stops the program, because `prices` is in flash. Copy the list to SRAM first, and double the prices there.'},
      {phase: 'crash', text: 'A load or a store stops the program. Does each store go to an address in SRAM, from 0x20000000?'},
      {phase: 'registers', wrong: ['a0'], text: 'The sum is wrong. Does the second loop add up the doubled prices in SRAM, and not the old ones in flash?'},
      {phase: 'again', text: 'The sum is right only for these prices. Load each price from the list, and copy it to SRAM.'},
      ...ENDS,
    ],
    general: 'First copy the 4 words from `prices` to SRAM in a loop. Then let both loops start at 0x20000000, where the copy is.',
    solution: {change: [['    la t0, prices\n    li t1, 4\nraise:\n', `    la t0, prices
    li t3, 0x20000000 # SRAM
    li t1, 4
copy:
    lw t2, 0(t0)
    sw t2, 0(t3)
    addi t0, t0, 4
    addi t3, t3, 4
    addi t1, t1, -1
    bne t1, x0, copy
    li t0, 0x20000000
    li t1, 4
raise:
`], ['    la t0, prices\n    li t1, 4\n    li a0, 0\n', '    li t0, 0x20000000\n    li t1, 4\n    li a0, 0\n']], why: 'The first loop copies the list to SRAM, so the stores that double the prices and the loads that add them work on the copy.'},
    pass: 'The list is copied to SRAM, and the prices are doubled there. The page also tried another first price.',
  },
};
