// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'half-words',
  title: 'Numbers of 2 bytes',
  objective: 'Optional. Load and store numbers of 16 bits.',
  intro: [
    'A number of 16 bits takes 2 bytes. The assembler writes such numbers after `.half` in the data. An `lh` loads 2 bytes and copies their leftmost bit into all the bits above them, as an `lb` does too.',
    'An `lhu` fills the bits above with zeros, as an `lbu` does. An `sh` stores the rightmost 16 bits of a register.',
  ],
  action: 'run',
  registers: ['t0', 't1', 't2', 't3'],
  memory: {temps: 'halves', total: 'halves', days: 'halves'},
  whole: true,
  fix: {
    goal: ['The list `temps` holds three temperatures in tenths of a degree, as numbers of 16 bits. They can be below 0. This program should add them up.', {list: [
      'Put the total in `t2` which is 245 here',
      'Store the total in `total` as a number of 2 bytes',
      'Leave `days` as it is',
    ]}, 'The program gets 65781 in `t2` and `days` changes too.'],
    program: asm`
.data
temps:
    .half 215, -40, 70
total:
    .half 0
days:
    .half 3

.text
.globl _start
_start:
    la t0, temps
    li t1, 3
    li t2, 0
loop:
    lhu t3, 0(t0)
    add t2, t2, t3
    addi t0, t0, 2
    addi t1, t1, -1
    bne t1, x0, loop
    la t0, total
    sd t2, 0(t0)
${ENDING}`,
    expect: {t2: 245, memory: {total: {halves: [245]}, days: {halves: [3]}}},
    again: [
      {name: 'numbers', set: {temps: {halves: [-100, -250, 1000]}}, expect: {t2: 650, memory: {total: {halves: [650]}, days: {halves: [3]}}}},
      {name: 'kept', set: {total: {halves: [7]}}, expect: {t2: 245, memory: {total: {halves: [245]}, days: {halves: [3]}}}},
      {name: 'moved', address: 0x40000, expect: {t2: 245, memory: {total: {halves: [245]}, days: {halves: [3]}}}},
    ],
    hints: [
      {phase: 'crash', text: 'The program used an address where it has no memory. Look at the register in brackets on each load and store. Does it hold an address in the list?'},
      {phase: 'registers', source: String.raw`\blb\s+t3\b`, text: 'An `lb` loads only 1 byte, and each temperature has 2. Which load reads 2 bytes and copies their leftmost bit?'},
      {phase: 'registers', regs: {t2: 65781}, text: 'The total is far too large. The `lhu` fills the bits above the 2 bytes with zeros, so -40 counts as 65496. Which load copies the leftmost bit instead?'},
      {phase: 'registers', regs: {t2: 175}, text: 'The total is 215 and -40 only, so the loop stopped one number early. How many numbers does the loop count?'},
      {phase: 'registers', source: String.raw`\baddi\s+t0\s*,\s*t0\s*,\s*(?!2\b)\d+`, text: 'Look at how far the address moves in each round. Each number has 2 bytes here.'},
      {phase: 'registers', regs: {t2: 215}, text: 'Only the first temperature was added. Does the loop go back for the next one?'},
      {phase: 'registers', regs: {t2: 645}, text: 'The loop loaded the first number each time. Does the address move on in each round?'},
      {phase: 'memory', holds: {days: {halves: [0]}}, source: String.raw`\bs[dw]\s+t2\b`, text: 'The total in `t2` is right, but `days` now holds 0. The store writes more than 2 bytes, so it also writes over the bytes after the total. Which store writes 2 bytes?'},
      {phase: 'memory', holds: {total: {halves: [0]}}, text: 'The total in `t2` is right, but `total` in memory still holds 0. Something has to store the total at that address.'},
      {phase: 'again', source: String.raw`\bsb\s+t2\b`, text: 'Nearly. The page tried other temperatures, and their total of 650 needs both bytes of `total` in memory. An `sb` stores only 1 byte. Which store writes 2 bytes?'},
      {phase: 'again', fails: ['kept'], text: 'Nearly. The page put 7 in `total` before the run, and your total grew by 7. Does the loop read one number more than the list has?'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then an address was wrong. Let `la` find each address.'},
      {phase: 'again', text: 'The total is right for these temperatures only. The page put other numbers in the list and the total did not follow. Let the program add the numbers that it loads.'},
    ],
    general: 'Each temperature has 2 bytes and may be below 0, so the load has to copy its leftmost bit. The store should write 2 bytes, as many as `total` has.',
    solution: {change: [['lhu t3, 0(t0)', 'lh t3, 0(t0)'], ['sd t2, 0(t0)', 'sh t2, 0(t0)']],
      why: 'An `lh` keeps -40 negative, and an `sh` writes only 2 bytes.'},
    pass: 'The total is right, and `days` keeps its 3. The page also tried other temperatures.',
  },
};
