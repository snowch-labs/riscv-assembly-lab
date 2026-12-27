// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'same-lines',
  title: 'Two lists in the same lines',
  objective: 'Say when two lists push each other out of the cache, and move one so that they do not.',
  intro: [
    'The cache of the model processor has 4 lines of 32 bytes, 128 bytes in all. Each 32 bytes of memory can use one line only: line 0, 1, 2, 3, and then 0 again. So two addresses 128 bytes apart use the same line.',
    'Here two lists of 16 numbers stand one after the other, so `b` starts 128 bytes after `a`.',
  ],
  program: asm`
.data
.balign 128
a:
    .dword 3, 1, 4, 1, 5, 9, 2, 6
    .dword 5, 3, 5, 8, 9, 7, 9, 3
b:
    .dword 2, 7, 1, 8, 2, 8, 1, 8
    .dword 2, 8, 4, 5, 9, 0, 4, 5
.text
.globl _start
_start:
    la t5, a
    la t6, b
    li t1, 16
    li t2, 0
loop:
    ld t3, 0(t5)
    ld t4, 0(t6)
    add t2, t2, t3
    add t2, t2, t4
    addi t5, t5, 8
    addi t6, t6, 8
    addi t1, t1, -1
    bne t1, x0, loop

${ENDING}`,
  action: 'run',
  noStep: true,
  model: {cache: true},
  registers: ['t1', 't2', 't3', 't4'],
  question: {
    line: 17,
    until: 'end',
    text: 'Each round loads a number of `a` on line 17 and a number of `b` on line 18. How many of the 32 loads miss the cache?',
    choices: [
      {value: 'A', label: '8, once for each 32 bytes',
        mistake: 'A miss always brings the next numbers for good',
        head: 'You chose A, but all 32 loads miss.',
        text: 'Each miss copies 32 bytes, but the next load needs the same line for the other list. It pushes the 32 bytes out before the loop uses them.'},
      {value: 'B', label: '16, only the loads of `b`',
        mistake: 'Only the second list has to wait',
        head: 'You chose B, but all 32 loads miss.',
        text: 'The load of `b` pushes the numbers of `a` out of the line. So the next load of `a` misses too.'},
      {value: 'C', label: '32, every load', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'A number of `a` and the number of `b` at the same place are 128 bytes apart, so they use the same line. Each load pushes out the 32 bytes that the next load needs.'},
    ],
    none: {head: 'All 32 loads miss.', text: 'A number of `a` and the number of `b` at the same place are 128 bytes apart, so they use the same line. Each load pushes out the 32 bytes that the next load needs.'},
  },
  run: 'Choose Run. In the memory table under the registers, look at the column Line for the rows of `a` and of `b`.',
  why: [
    'The rows `a` and `b` both use line 0, and the rows `a + 32` and `b + 32` both use line 1.',
    'The load on line 17 copied 32 bytes of `a` into line 0. The load on line 18 then needed line 0 for `b`, and pushed `a` out. In the next round the load of `a` missed again, and pushed `b` out.',
    'So every load missed, and the loop waited 320 cycles. The cache has room for both, but the two lists use the same lines.',
  ],
  tries: ['Change the 16 on line 14 to 4, so that the loop adds 4 numbers of each list. How many loads miss now? Decide first, then run the program.'],
  takeaway: 'Addresses 128 bytes apart use the same line of this cache. Two lists that a loop reads together push each other out when they are 128 bytes apart.',
  fix: {
    goal: ['This program adds 16 morning and 16 evening temperatures. The list `evening` starts 128 bytes after `morning`, so every load misses. Put 32 bytes of room before `evening` with a `.zero` line, so that the two lists use other lines.', {list: [
      'The register `t4` should still end with the sum of all 32 numbers',
      'At most 8 loads should miss the cache on the model processor',
    ]}],
    program: asm`
.data
.balign 128
morning:
    .dword 6, 5, 7, 8, 9, 7, 6, 5
    .dword 4, 6, 8, 9, 7, 5, 6, 7
evening:
    .dword 9, 8, 9, 11, 12, 10, 9, 8
    .dword 7, 9, 11, 12, 10, 8, 9, 10
.text
.globl _start
_start:
    la t0, morning
    la t3, evening
    li t6, 16
    li t4, 0
loop:
    ld t1, 0(t0)
    ld t2, 0(t3)
    add t4, t4, t1
    add t4, t4, t2
    addi t0, t0, 8
    addi t3, t3, 8
    addi t6, t6, -1
    bne t6, x0, loop

${ENDING}`,
    registers: ['t4', 't6', 't1', 't2'],
    expect: {t4: 257, model: {misses: {atMost: 8}}},
    again: [{name: 'temperatures', set: {morning: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], evening: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]}, expect: {t4: 168}}],
    hints: [
      {phase: 'endless', text: 'The program does not end. Does `t6` still count down to 0?'},
      {phase: 'registers', text: 'The register `t4` should end with 257, the sum of all 32 numbers. A `.zero` line adds room, and changes no number of the lists.'},
      {phase: 'again', text: 'The sum is right for these numbers only. The page put other numbers in the lists, and your program did not follow. Let the loop load each number.'},
      {phase: 'model', source: /\.zero\s+128\b/, text: 'With 128 bytes of room, `evening` is 256 bytes after `morning`: still a multiple of 128, so the two lists use the same lines. Try 32 bytes.'},
      {phase: 'model', text: 'The sum is right, but more than 8 loads miss. Look at the column Line in the memory table: do the rows of `morning` and of `evening` use the same lines?',
        more: 'Add the line `.zero 32` just before `evening:`. Then `evening` starts 160 bytes after `morning`, and uses other lines.'},
    ],
    general: 'Add the line `.zero 32` just before `evening:`, so that `evening` starts 160 bytes after `morning`, and the lists use other lines.',
    solution: {change: [['evening:', '    .zero 32\nevening:']],
      why: 'Now each number of `evening` uses the line after the one that the number of `morning` at the same place uses, so each load finds its line free.'},
    pass: 'Only 8 loads miss now, and not 32. The page also put other numbers in the lists and the sum followed.',
  },
};
