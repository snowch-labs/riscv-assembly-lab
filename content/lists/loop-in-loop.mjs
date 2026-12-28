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
    goal: ['The table has 3 rows of 3 numbers. This program should add up each row, and store the sum of each row in the list `sums` in order.', {list: [
      'The sums should be 6, 15 and 24',
      'Leave the table as it is',
    ]}, 'The program stores 6, 4 and 5.'],
    program: asm`
.data
table:
    .dword 1, 2, 3
    .dword 4, 5, 6
    .dword 7, 8, 9
sums:
    .dword 0, 0, 0
.text
.globl _start
_start:
    la t0, table
    la t5, sums
    li t4, 3
    li t1, 3
rows:
    li t2, 0
next:
    ld t3, 0(t0)
    add t2, t2, t3
    addi t0, t0, 8
    addi t1, t1, -1
    blt x0, t1, next
    sd t2, 0(t5)
    addi t5, t5, 8
    addi t4, t4, -1
    bne t4, x0, rows
${ENDING}`,
    expect: {memory: {table: [1, 2, 3, 4, 5, 6, 7, 8, 9], sums: [6, 15, 24]}},
    again: [
      {name: 'numbers', set: {table: [10, 20, 30, 1, 1, 1, -5, 0, -5]}, expect: {memory: {table: [10, 20, 30, 1, 1, 1, -5, 0, -5], sums: [60, 3, -10]}}},
      {name: 'moved', address: 0x40000, expect: {memory: {table: [1, 2, 3, 4, 5, 6, 7, 8, 9], sums: [6, 15, 24]}}},
    ],
    hints: [
      {phase: 'crash', text: 'The program used an address where it has no memory. Step through and watch `t0` and the counters at the start of each row. Does each loop stop where it should?'},
      {phase: 'memory', source: String.raw`^(?![^]*\bsums\s*:)`, text: 'The name `sums` is gone, so the page cannot find the sums. Put the name back in front of the list.'},
      {phase: 'memory', holds: {sums: [6, 4, 5]}, text: 'The first sum is right. The second sum is only 4, the first number of its row. Step to the start of the second row. What does `t1` hold there?', more: 'The register `t2` starts again at 0 for each row, after the label `rows` and before the loads. The count of the inner loop has to start again there too.'},
      {phase: 'memory', holds: {sums: [6, 21, 45]}, text: 'Each sum goes on from the one before. Where does `t2` start again at 0 for each row?'},
      {phase: 'memory', holds: {sums: [45, 0, 0]}, text: 'All 9 numbers went into one sum. Each row needs a sum of its own, so let the inner loop count the 3 numbers of one row.'},
      {phase: 'memory', holds: {sums: [6, 0, 0]}, text: 'Only the first sum was stored. Does the outer loop go back for the next row?'},
      {phase: 'memory', holds: {sums: [0, 0, 0]}, source: String.raw`^(?![^]*\bsd\s+t2\s*,)`, text: 'The list `sums` still holds 0, 0 and 0. Does the program store each sum at the address in `t5` and move that address on?'},
      {phase: 'memory', holds: {sums: [0, 0, 0]}, text: 'Each sum is 0. Does each round of the inner loop add the number that it loaded to `t2`?'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then an address was wrong. Let `la` find each address.'},
      {phase: 'again', text: 'The sums are right for these numbers only. The page put other numbers in the table, and one sum below 0, and the sums did not follow.'},
    ],
    general: 'The inner loop counts the numbers of one row in `t1` as it goes. Look at where that count gets its 3, and how often that line runs.',
    solution: {change: [['    li t1, 3\nrows:\n', 'rows:\n    li t1, 3\n']],
      why: 'Now each round of the outer loop sets the count of the inner loop to 3 again, as it sets the sum to 0.'},
    pass: 'Each row has its own sum now. The page also tried other numbers in the table.',
  },
};
