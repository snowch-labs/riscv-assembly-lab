// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'room-between',
  title: 'Room between two lists',
  objective: 'Optional. Find two lists that push each other out of the cache, and change the room between them.',
  intro: ['Someone left 64 bytes of room after the list `price` for numbers that were never added. Now the two lists push each other out.'],
  action: 'run',
  model: {cache: true},
  registers: ['t2', 't1', 't3', 't4'],
  fix: {
    goal: ['This program adds up price times count for 8 goods. Change the room between the two lists, so that they no longer use the same lines.', {list: [
      'The register `t2` should end with the sum of the 8 products',
      'At most 4 loads should miss the cache on the model processor',
    ]}],
    program: asm`
.data
.balign 128
price:
    .dword 3, 5, 2, 8, 4, 6, 1, 7
    .zero 64
count:
    .dword 2, 1, 4, 1, 3, 2, 5, 1
.text
.globl _start
_start:
    la t5, price
    la t6, count
    li t1, 8
    li t2, 0
loop:
    ld t3, 0(t5)
    ld t4, 0(t6)
    mul t3, t3, t4
    add t2, t2, t3
    addi t5, t5, 8
    addi t6, t6, 8
    addi t1, t1, -1
    bne t1, x0, loop

${ENDING}`,
    expect: {t2: 63, model: {misses: {atMost: 4}}},
    again: [{name: 'numbers', set: {price: [1, 2, 3, 4, 5, 6, 7, 8], count: [1, 1, 1, 1, 1, 1, 1, 1]}, expect: {t2: 36}}],
    hints: [
      {phase: 'endless', text: 'The program does not end. Does `t1` still count down to 0?'},
      {phase: 'crash', text: 'The program broke off at a load. Does each `la` still put the address of its list in the register that the loop loads from? And does the loop stop at the end of the lists?'},
      {phase: 'registers', text: 'The register `t2` should end with 63, the sum of price times count. A `.zero` line adds room, and changes no number of the lists.'},
      {phase: 'again', text: 'The sum is right for these numbers only. The page put other numbers in the lists, and your program did not follow. Let the loop load each number.'},
      {phase: 'model', source: String.raw`^(?![\s\S]*\.balign\s+(128|256|512|1024)\b)`, text: 'The sum is right, but more loads miss than they should. The line with `.balign` and 128 is gone, so the data no longer starts where the first line of the cache starts. Put it back above the first label.'},
      {phase: 'model', text: 'The sum is right, but more than 4 loads miss. Look at the column Line in the memory table: where does `count` start, and which lines does it use?',
        more: 'Take out the `.zero` line. Then `count` starts 64 bytes after `price` and uses the two lines of the cache that the first list leaves free.'},
    ],
    general: 'Take out the `.zero` line. Then `count` starts 64 bytes after `price` and uses the two lines of the cache that the first list leaves free.',
    solution: {change: [['    .zero 64\n', '']],
      why: 'Without the room, `count` starts 64 bytes after `price` and uses the two lines of the cache that the first list leaves free.'},
    pass: 'Only 4 loads miss now, and not 16. The page also put other numbers in the lists and the sum followed.',
  },
};
