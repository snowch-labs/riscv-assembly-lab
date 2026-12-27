// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'two-places',
  title: 'Two places for each line',
  objective: 'Say how a cache with two places in each set keeps two lists that push each other out of a simpler cache.',
  intro: [
    'In the cache of lesson {same-lines}, 32 bytes of memory can use one line only, so two lists 128 bytes apart push each other out. This model cache has the same 4 lines of 32 bytes, but as 2 sets of 2 places. Each 32 bytes of memory can use one set: set 0, 1, and then 0 again. A miss copies its 32 bytes into an empty place of its set, or else over the line used longest ago.',
    'The program is the same: two lists of 16 numbers, with the list `b` 128 bytes after the list `a` starts. The second `ld` loads from 128 bytes past the address in `t5` and so reaches the same place in the second list.',
  ],
  program: asm`
.data
.balign 128
a:  .dword 3, 1, 4, 1, 5, 9, 2, 6
    .dword 5, 3, 5, 8, 9, 7, 9, 3
b:  .dword 2, 7, 1, 8, 2, 8, 1, 8
    .dword 2, 8, 4, 5, 9, 0, 4, 5
.text
.globl _start
_start:
    la t5, a
    la t6, b
    li t2, 0
loop:
    ld t3, 0(t5)
    ld t4, 128(t5)
    add t2, t2, t3
    add t2, t2, t4
    addi t5, t5, 8
    bne t5, t6, loop

${ENDING}`,
  action: 'run',
  noStep: true,
  model: {cache: {ways: 2}},
  registers: ['t2', 't3', 't4', 't5'],
  question: {
    line: 14,
    until: 'end',
    text: 'With 2 places in each set, how many of the 32 loads on lines 14 and 15 miss the cache?',
    choices: [
      {value: 'A', label: '32, as with one place',
        mistake: 'A cache of the same size misses as often',
        head: 'You chose A, but only 8 loads miss.',
        text: 'The 32 bytes of `a` and of `b` use the same set, but the set has 2 places. So both stay, and the next three rounds find them.'},
      {value: 'B', label: '8', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The 32 bytes of `a` take one place of the set, and those of `b` the other. Each 32 bytes are copied once: 4 for each list.'},
      {value: 'C', label: '4',
        mistake: 'Two places copy twice as much at a time',
        head: 'You chose C, but 8 loads miss.',
        text: 'A miss still copies 32 bytes, 4 numbers. Each list fills 128 bytes, so each list misses 4 times: 8 in all.'},
    ],
    none: {head: '8 of the 32 loads miss.', text: 'The 32 bytes of `a` take one place of the set, and those of `b` the other. Each 32 bytes are copied once: 4 for each list.'},
  },
  run: 'Choose Run. Under the memory table, the cache at the end shows 2 places in each set.',
  why: [
    'The rows of `a` and `b` that are 128 bytes apart use the same set, as they used the same line before. Now the set has a place for each.',
    'So each 32 bytes were copied once, and the loop waited 80 cycles, not 320. The cache holds the same 128 bytes, kept in another way.',
    'Two places do not help with three lists that use the same set: the third pushes out one of the others.',
  ],
  tries: ['Change the 128 on line 15 to 64, so that the second load reads 64 bytes further on than the first. How many loads miss now? Decide first, then run the program.'],
  takeaway: 'A cache with 2 places in each set keeps two lists that use the same set. A third list in the same set pushes them out again.',
  fix: {
    goal: ['This program adds three lists of 16 numbers. They stand 128 bytes apart, so all three use the same set, and the 2 places are not enough: every load misses. Move `blue` with a `.zero` line, so that it uses the other set.', {list: [
      'The register `t5` should still end with the sum of all 48 numbers',
      'At most 12 loads should miss the cache on the model processor',
    ]}],
    program: asm`
.data
.balign 128
red:
    .dword 1, 2, 3, 4, 5, 6, 7, 8
    .dword 8, 7, 6, 5, 4, 3, 2, 1
green:
    .dword 2, 4, 6, 8, 2, 4, 6, 8
    .dword 1, 3, 5, 7, 1, 3, 5, 7
blue:
    .dword 5, 5, 5, 5, 5, 5, 5, 5
    .dword 9, 9, 9, 9, 9, 9, 9, 9
.text
.globl _start
_start:
    la t0, red
    la t1, green
    la t2, blue
    li t6, 16
    li t5, 0
loop:
    ld t3, 0(t0)
    ld t4, 0(t1)
    add t5, t5, t3
    add t5, t5, t4
    ld t3, 0(t2)
    add t5, t5, t3
    addi t0, t0, 8
    addi t1, t1, 8
    addi t2, t2, 8
    addi t6, t6, -1
    bne t6, x0, loop

${ENDING}`,
    registers: ['t5', 't6', 't3', 't4'],
    expect: {t5: 256, model: {misses: {atMost: 12}}},
    again: [{name: 'numbers', set: {red: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], green: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2], blue: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]}, expect: {t5: 96}}],
    hints: [
      {phase: 'endless', text: 'The program does not end. Does `t6` still count down to 0?'},
      {phase: 'crash', text: 'The program broke off at a load. Does each `la` still put the address of its list in the register that the loop loads from? And does the loop stop at the end of the lists?'},
      {phase: 'registers', text: 'The register `t5` should end with 256, the sum of all 48 numbers. A `.zero` line adds room, and changes no number of the lists.'},
      {phase: 'again', text: 'The sum is right for these numbers only. The page put other numbers in the lists, and your program did not follow. Let the loop load each number.'},
      {phase: 'model', source: String.raw`^(?![\s\S]*\.balign\s+128\b)`, text: 'The sum is right, but more loads miss than they should. The line with `.balign` and 128 is gone, so the data no longer starts where the first line of the cache starts. Put it back above the first label.'},
      {phase: 'model', text: 'The sum is right, but more than 12 loads miss. Look at the column Set in the memory table: how many lists use each set?',
        more: 'Add a `.zero` line of 32 bytes just before the label `blue` and nothing else. Then the rows of that list use the other set.'},
    ],
    general: 'Add a `.zero` line of 32 bytes just before the label `blue` and nothing else. Then each row of that list uses the other set from the rows of the other two lists.',
    solution: {change: [['blue:', '    .zero 32\nblue:']],
      why: 'Now two of the lists share the 2 places of one set and `blue` uses the other set, so each 32 bytes are copied once.'},
    pass: 'Only 12 loads miss now, and not 48. The page also put other numbers in the lists and the sum followed.',
  },
};
