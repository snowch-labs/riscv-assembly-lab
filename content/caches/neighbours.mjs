// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'neighbours',
  title: 'A load brings its neighbours',
  objective: 'Say how many loads of a list miss the cache when a loop reads the numbers in order.',
  intro: [
    'Memory is slow, so a processor keeps copies of the bytes it used last in a small, fast memory: the cache. A load that finds its number there is a hit. A load that does not is a miss: it copies a whole line of 32 bytes into the cache, the 8 bytes it needs and their neighbours. This model processor has a cache of 4 lines, and a miss waits 10 cycles.',
    'The line with `.balign` and 128 puts `nums` at an address that is a multiple of 128. So the list starts where line 0 of the cache starts. Real caches are far larger, so their numbers differ.',
  ],
  program: asm`
.data
.balign 128
nums:
    .dword 4, 7, 1, 9, 6, 2, 8, 3
.text
.globl _start
_start:
    la t0, nums
    li t1, 8
    li t2, 0
loop:
    ld t3, 0(t0)
    add t2, t2, t3
    addi t0, t0, 8
    addi t1, t1, -1
    bne t1, x0, loop

${ENDING}`,
  action: 'run',
  // Run shows all that the question needs: the panel marks every load.
  noStep: true,
  model: {cache: true},
  registers: ['t0', 't1', 't2', 't3'],
  question: {
    line: 12,
    until: 'end',
    text: 'The loop loads the 8 numbers of `nums` in order, with the `ld` on line 12. How many of those 8 loads miss the cache?',
    choices: [
      {value: 'A', label: '8, one for each number',
        mistake: 'Each load goes to memory for its own 8 bytes',
        head: 'You chose A, but only 2 loads miss.',
        text: 'A miss copies 32 bytes, 4 numbers, into the cache. So the 3 loads after a miss find their numbers there.'},
      {value: 'B', label: '2', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The first load copies the numbers 4, 7, 1 and 9. The fifth load needs the next 32 bytes, so it misses and copies 6, 2, 8 and 3.'},
      {value: 'C', label: '1, the first load',
        mistake: 'One miss brings the whole list into the cache',
        head: 'You chose C, but 2 loads miss.',
        text: 'A miss copies one line of 32 bytes, which holds 4 of the 8 numbers. The fifth number is in the next 32 bytes, so its load misses too.'},
    ],
    none: {head: '2 of the 8 loads miss.', text: 'The first load copies the numbers 4, 7, 1 and 9. The fifth load needs the next 32 bytes, so it misses and copies 6, 2, 8 and 3.'},
  },
  run: 'Choose Run. Under the registers, the model shows the memory that the loads used, 32 bytes in each row. M in a box is a load that missed, and H a load that found its number in the cache.',
  why: [
    'The first load missed. It copied the 32 bytes that start at `nums` into the cache: the numbers 4, 7, 1 and 9. The next three loads found them there.',
    'The fifth load needed the next 32 bytes, which were not in the cache. It missed and copied the next 4 numbers.',
    'So 2 of the 8 loads waited 10 cycles each. A loop that reads a list in order misses once for each 32 bytes of it.',
  ],
  tries: ['Change the 8 on line 9 to 5, so that the loop adds the first 5 numbers. How many loads miss now? Decide first, then run the program.'],
  takeaway: 'A miss copies 32 bytes into the cache, so the numbers next to it are fast. A loop that reads a list in order misses once for each 32 bytes.',
  fix: {
    goal: ['This program adds 6 prices. Each price has a `.zero` line of 24 bytes after it, so the prices stand 32 bytes apart, and every load misses. Put the prices side by side, and let the loop read them.', {list: [
      'The register `t4` should still end with the sum of the 6 prices',
      'At most 2 loads should miss the cache on the model processor',
    ]}],
    program: asm`
.data
.balign 128
prices:
    .dword 12
    .zero 24
    .dword 5
    .zero 24
    .dword 30
    .zero 24
    .dword 8
    .zero 24
    .dword 15
    .zero 24
    .dword 20
    .zero 24
.text
.globl _start
_start:
    la t5, prices
    li t6, 6
    li t4, 0
loop:
    ld t0, 0(t5)
    add t4, t4, t0
    addi t5, t5, 32
    addi t6, t6, -1
    bne t6, x0, loop

${ENDING}`,
    registers: ['t4', 't5', 't6', 't0'],
    expect: {t4: 90, model: {misses: {atMost: 2}}},
    again: [{name: 'count', register: 't6', from: 6, to: 4, expect: {t4: 55}}],
    hints: [
      {phase: 'endless', text: 'The program does not end. Does `t6` still count down to 0?'},
      {phase: 'crash', text: 'The program broke off at a load. Does the loop still start at `prices` and stop after the 6 prices?'},
      {phase: 'registers', source: String.raw`^(?![\s\S]*\.zero)[\s\S]*addi\s+t5\s*,\s*t5\s*,\s*32\b`, text: 'The prices are side by side now, but the `addi` on `t5` still moves it on by 32 bytes. How far apart are the prices now?'},
      {phase: 'registers', source: String.raw`\.zero[^\n]*\n\s*\.dword[\s\S]*addi\s+t5\s*,\s*t5\s*,\s*8\b`, text: 'The loop now moves on by 8 bytes, but some of the `.zero` lines are still between the prices. The loop adds those zeros in place of prices. Take out every `.zero` line.'},
      {phase: 'registers', text: 'The register `t4` should end with 90, the sum of the 6 prices. The prices should stand side by side as given, and the `addi` on `t5` should move it on by 8 bytes, the size of one price.'},
      {phase: 'again', text: 'The sum is right for 6 prices only. The page put 4 in `t6` and your program did not follow. Let the loop add as many prices as `t6` says.'},
      {phase: 'model', source: String.raw`^(?![\s\S]*\.balign\s+(128|256|512|1024)\b)`, text: 'The sum is right, but more loads miss than they should. The line with `.balign` and 128 is gone, so the data no longer starts where the first line of the cache starts. Put it back above the first label.'},
      {phase: 'model', text: 'The sum is right, but more than 2 loads miss. Look at the rows of the memory table: are all 6 prices in the first two rows?',
        more: 'Take out every `.zero` line, so that the 6 prices fill 48 bytes, and let `t5` move on by 8 bytes.'},
    ],
    general: 'Take out the `.zero` lines so that the prices stand side by side. Then let the `addi` on `t5` move it on by 8 bytes.',
    solution: {change: [['    .dword 12\n    .zero 24\n    .dword 5\n    .zero 24\n    .dword 30\n    .zero 24\n    .dword 8\n    .zero 24\n    .dword 15\n    .zero 24\n    .dword 20\n    .zero 24\n', '    .dword 12, 5, 30, 8, 15, 20\n'], ['addi t5, t5, 32', 'addi t5, t5, 8']],
      why: 'Side by side the 6 prices fill 48 bytes: the first load copies 4 of them, and the fifth load the last 2.'},
    pass: 'Only 2 loads miss now, and not 6. The page also let the loop add 4 prices, and the sum followed.',
  },
};
