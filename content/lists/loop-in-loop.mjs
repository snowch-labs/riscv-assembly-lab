// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'loop-in-loop',
  title: 'A loop inside a loop',
  objective: 'Optional. Go through a table, one row after another.',
  intro: [
    'A table of numbers has rows. A loop inside another loop can go through it. The inner loop goes along one row, and the outer loop goes on to the next row.',
    'So each round of the outer loop runs the whole inner loop again.',
  ],
  action: 'run',
  registers: ['t1', 't2', 't3', 't4'],
  memory: true,
  whole: true,
  fix: {
    goal: ['The table has 3 rows of 3 numbers. This program should add up all 9 numbers and leave the total in `t2` at the end. It should be 45, but the program gets 15.'],
    program: asm`
.data
table:
    .dword 1, 2, 3
    .dword 4, 5, 6
    .dword 7, 8, 9

.text
.globl _start
_start:
    la t0, table
    li t2, 0
    li t4, 3
    li t1, 3
rows:
next:
    ld t3, 0(t0)
    add t2, t2, t3
    addi t0, t0, 8
    addi t1, t1, -1
    blt x0, t1, next
    addi t4, t4, -1
    bne t4, x0, rows
${ENDING}`,
    expect: {t2: 45},
    again: [
      {name: 'numbers', set: {table: [10, 20, 30, 1, 1, 1, -5, 0, 5]}, expect: {t2: 63}},
      {name: 'moved', address: 0x40000, expect: {t2: 45}},
    ],
    hints: [
      {phase: 'crash', text: 'The program used an address where it has no memory. Step through and watch `t0` and the counters at the start of each row. Does each loop stop where it should?'},
      {phase: 'registers', regs: {t2: 15}, text: 'The first row was added in full, and then only one number of each other row. Step to the start of the second row. What does `t1` hold there?', more: 'Each round of the outer loop has to set the count of the inner loop again, after the label `rows` and before the loads.'},
      {phase: 'registers', regs: {t2: 6}, text: 'Only the first three numbers were added, 6 in all. Step through and count how often each loop goes round.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address of the table.'},
      {phase: 'again', text: 'The total is right for these numbers only. The page put other numbers in the table, also a negative one, and the total did not follow.'},
    ],
    general: 'The inner loop counts the numbers of one row in `t1` as it goes. Look at where that count gets its 3, and how often that line runs.',
    solution: {change: [['    li t1, 3\nrows:\n', 'rows:\n    li t1, 3\n']],
      why: 'Now each round of the outer loop sets the count of the inner loop to 3 again.'},
    pass: 'Each row is added in full now. The page also tried other numbers in the table.',
  },
};
