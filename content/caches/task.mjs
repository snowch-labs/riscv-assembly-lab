// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'Sum a table fast',
  objective: 'Explain why a loop over a table misses on every load, and order it so that most loads are fast.',
  intro: ['This program adds up a table of 8 rows of 4 numbers, column by column, and every load misses the cache. Find out why in the memory table, then change the loops. Everything you need is in lessons {neighbours}, {rows-columns} and {same-lines}.'],
  action: 'run',
  model: {cache: true},
  registers: ['t2', 't1', 't4', 't5'],
  fix: {
    goal: ['Add up the same table, with at most 8 loads that miss.', {list: [
      'The register `t2` should end with the sum of the 32 numbers of `table`',
      'Each row of `table` has 4 numbers of 8 bytes, so a row fills 32 bytes',
      'At most 8 loads should miss the cache on the model processor',
    ]}],
    program: asm`
.data
.balign 128
table:
    .dword 4, 9, 2, 7
    .dword 3, 5, 8, 1
    .dword 6, 2, 9, 4
    .dword 8, 1, 5, 3
    .dword 2, 7, 4, 6
    .dword 9, 3, 1, 8
    .dword 5, 6, 7, 2
    .dword 1, 8, 3, 9
.text
.globl _start
_start:
    la t0, table
    li t4, 4
    li t2, 0
column:
    addi t5, t0, 0
    li t1, 8
down:
    ld t3, 0(t5)
    add t2, t2, t3
    addi t5, t5, 32
    addi t1, t1, -1
    bne t1, x0, down
    addi t0, t0, 8
    addi t4, t4, -1
    bne t4, x0, column

${ENDING}`,
    expect: {t2: 158, model: {misses: {atMost: 8}}},
    again: [{name: 'numbers', set: {table: [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8]}, expect: {t2: 144}}],
    hints: [
      {phase: 'endless', text: 'The program does not end. Do `t1` and `t4` still count down to 0?'},
      {phase: 'crash', text: 'The program broke off at a load. Does each row start at an address in `table` and does each loop stop at the end of the table? It is 8 rows of 32 bytes.'},
      {phase: 'registers', text: 'The register `t2` should end with 158, the sum of the 32 numbers. Along a row a loop runs 4 times and moves on by 8 bytes. Down the rows it runs 8 times and moves on by 32 bytes.'},
      {phase: 'again', text: 'The sum is right for these numbers only. The page put other numbers in the table, and your program did not follow. Let the loop load each number.'},
      {phase: 'model', source: String.raw`^(?![\s\S]*\.balign\s+(128|256|512|1024)\b)`, text: 'The sum is right, but more loads miss than they should. The line with `.balign` and 128 is gone, so the data no longer starts where the first line of the cache starts. Put it back above the first label.'},
      {phase: 'model', text: 'The sum is right, but more than 8 loads miss. A row fills one line of the cache, and row 4 uses the same line as row 0. So going down a column, rows 4 to 7 push out rows 0 to 3. Let the inner loop go along a row.',
        more: 'In the inner loop, move `t5` on by 8 bytes, 4 times. In the outer loop, move `t0` on by 32 bytes, 8 times.'},
    ],
    general: 'Let the inner loop go along a row: 4 times, 8 bytes on. Let the outer loop go from row to row: 8 times, 32 bytes on.',
    solution: {change: [['li t4, 4', 'li t4, 8'], ['li t1, 8', 'li t1, 4'], ['addi t5, t5, 32', 'addi t5, t5, 8'], ['addi t0, t0, 8', 'addi t0, t0, 32']],
      why: 'Row after row, the loop reads the table in order: one miss brings a whole row of 4 numbers, and the next three loads find them.'},
    pass: 'Only 8 loads miss now, and not 32. Going down a column, rows 4 to 7 used the same lines as rows 0 to 3 and pushed them out. Row after row, each miss brings 4 numbers that the next loads use. The page also put other numbers in the table and the sum followed.',
  },
};
