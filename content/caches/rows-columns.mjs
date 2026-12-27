// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'rows-columns',
  title: 'Rows and columns',
  objective: 'Say how many loads miss when a loop goes down a column of a table, and order a loop to read the table row after row.',
  intro: [
    'A table is one list in memory: row 0, then row 1, and so on. Here each row has 8 numbers of 8 bytes, so a row fills 64 bytes. A miss copies 32 bytes into the cache of the model processor, and waits 10 cycles.',
    'The loop adds column 0, the first number of each row. So `t5` moves on by 64 bytes each time, one whole row.',
  ],
  program: asm`
.data
.balign 128
table:
    .dword 1, 2, 3, 4, 5, 6, 7, 8
    .dword 2, 3, 4, 5, 6, 7, 8, 9
    .dword 3, 4, 5, 6, 7, 8, 9, 1
    .dword 4, 5, 6, 7, 8, 9, 1, 2
.text
.globl _start
_start:
    la t5, table
    li t1, 4
    li t2, 0
loop:
    ld t3, 0(t5)
    add t2, t2, t3
    addi t5, t5, 64
    addi t1, t1, -1
    bne t1, x0, loop

${ENDING}`,
  action: 'run',
  noStep: true,
  model: {cache: true},
  registers: ['t1', 't2', 't3', 't5'],
  question: {
    line: 15,
    until: 'end',
    text: 'The `ld` on line 15 loads the 4 numbers of column 0, one from each row. How many of those 4 loads miss the cache?',
    choices: [
      {value: 'A', label: '1, the first load',
        mistake: 'The numbers of a column stand together in memory',
        head: 'You chose A, but all 4 loads miss.',
        text: 'The numbers of a column are a whole row apart, 64 bytes. A miss copies 32 bytes, so the next number of the column is not among them.'},
      {value: 'B', label: '2, every other load',
        mistake: 'A miss copies the next row too',
        head: 'You chose B, but all 4 loads miss.',
        text: 'A row fills 64 bytes, and a miss copies 32. So a miss copies half of its own row, and nothing of the next row.'},
      {value: 'C', label: '4, every load', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The numbers of a column are 64 bytes apart. Each miss copies 32 bytes, and the loop uses only 8 of them.'},
    ],
    none: {head: 'All 4 loads miss.', text: 'The numbers of a column are 64 bytes apart. Each miss copies 32 bytes, and the loop uses only 8 of them.'},
  },
  run: 'Choose Run. In the memory table under the registers, look at which of the 8 bytes of each row the loop used.',
  why: [
    'Each load copied the 32 bytes of its row from that number on, and the loop then jumped 64 bytes to the next row. The other 3 numbers that each miss copied were never used.',
    'Row 2 starts 128 bytes after row 0, so it uses the same line of the cache. A loop that goes down every column also pushes out the bytes that the next column needs.',
    'Along a row, the loop would read 4 numbers for each miss.',
  ],
  tries: ['Change the 64 on line 17 to 8. Now the loop adds the first 4 numbers of row 0. How many loads miss? Decide first, then run the program.'],
  takeaway: 'A table is stored row after row. A loop that goes along a row reads memory in order, and misses less than a loop that goes down a column.',
  fix: {
    goal: ['This program adds up the scores of 4 players in 8 rounds, one row for each player. It goes down the columns, and every load misses. Let it go along the rows: the inner loop along the 8 scores of a player, and the outer loop over the 4 players.', {list: [
      'The register `t6` should still end with the sum of all 32 scores',
      'At most 8 loads should miss the cache on the model processor',
    ]}],
    program: asm`
.data
.balign 128
scores:
    .dword 7, 3, 9, 4, 6, 8, 2, 5
    .dword 5, 6, 4, 8, 7, 3, 9, 1
    .dword 9, 2, 6, 5, 3, 7, 4, 8
    .dword 3, 8, 5, 2, 9, 4, 6, 7
.text
.globl _start
_start:
    la t3, scores
    li t1, 8
    li t6, 0
outer:
    addi t4, t3, 0
    li t2, 4
inner:
    ld t0, 0(t4)
    add t6, t6, t0
    addi t4, t4, 64
    addi t2, t2, -1
    bne t2, x0, inner
    addi t3, t3, 8
    addi t1, t1, -1
    bne t1, x0, outer

${ENDING}`,
    registers: ['t6', 't1', 't2', 't4'],
    expect: {t6: 175, model: {misses: {atMost: 8}}},
    again: [{name: 'scores', set: {scores: [1, 2, 3, 4, 5, 6, 7, 8, 1, 2, 3, 4, 5, 6, 7, 8, 1, 2, 3, 4, 5, 6, 7, 8, 1, 2, 3, 4, 5, 6, 7, 8]}, expect: {t6: 144}}],
    hints: [
      {phase: 'endless', text: 'The program does not end. Do `t1` and `t2` still count down to 0?'},
      {phase: 'crash', text: 'The program broke off at a load. Does each row start at an address in `scores` and does each loop stop at the end of the table? A row is 8 scores of 8 bytes, and there are 4 rows.'},
      {phase: 'registers', text: 'The register `t6` should end with 175, the sum of all 32 scores. Along a row the inner loop runs 8 times and moves on by 8 bytes. Over the players the outer loop runs 4 times and moves on by 64 bytes, a whole row.'},
      {phase: 'again', text: 'The sum is right for these scores only. The page put other scores in the table, and your program did not follow. Let the loop load each score.'},
      {phase: 'model', source: String.raw`^(?![\s\S]*\.balign\s+(128|256|512|1024)\b)`, text: 'The sum is right, but more loads miss than they should. The line with `.balign` and 128 is gone, so the data no longer starts where the first line of the cache starts. Put it back above the first label.'},
      {phase: 'model', text: 'The sum is right, but more than 8 loads miss. Look at the memory table: does the inner loop still jump from one row to the next?',
        more: 'In the inner loop, move `t4` on by 8 bytes, 8 times. In the outer loop, move `t3` on by 64 bytes, 4 times.'},
    ],
    general: 'Let the inner loop go along a row: 8 times, 8 bytes on. Let the outer loop go from row to row: 4 times, 64 bytes on.',
    solution: {change: [['li t1, 8', 'li t1, 4'], ['li t2, 4', 'li t2, 8'], ['addi t4, t4, 64', 'addi t4, t4, 8'], ['addi t3, t3, 8', 'addi t3, t3, 64']],
      why: 'Now the inner loop reads 8 scores side by side, so each miss brings 4 scores that the next loads use.'},
    pass: 'Only 8 loads miss now, and not 32. The page also put other scores in the table and the sum followed.',
  },
};
