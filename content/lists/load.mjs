// SPDX-License-Identifier: MIT
import {MEMORY} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

const program = (name, value, lines) => asm`
.data
${name}:
    .dword ${value}

.text
.globl _start
_start:
${lines}

${ENDING}`;

export default {
  id: 'load',
  title: 'Load a number from memory',
  objective: 'Get a number that is not in a register.',
  intro: [
    'The processor has only 32 registers, so programs keep most numbers in memory. Memory is a long row of numbered places. The number of a place is called its address.',
    MEMORY,
    'Lines 1 to 3 put the number 250 in memory, and the name `price` marks its place. Two instructions are new. The name `la` is short for load address, and `ld` is short for load doubleword. A doubleword has 64 bits, as many as a register.',
  ],
  program: program('price', 250, `    la t0, price
    ld t1, 0(t0)`),
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  memory: true,
  whole: true,
  question: {
    line: 8,
    until: 9,
    text: 'What does `t0` hold when line 8 has run?',
    choices: [
      {value: 'A', label: 'The number 250',
        mistake: 'The name of a place stands for the number in it, as a variable does in other languages',
        head: 'You chose A, but `t0` holds an address.',
        text: 'The name `price` stands for a place in memory. Line 8 finds out where that place is. The 250 stays in memory until line 9 loads the number.'},
      {value: 'B', label: 'The address of the 250', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Line 8 finds out where the place `price` is. The 250 stays in memory until line 9 loads the number.'},
      {value: 'C', label: 'The word `price`',
        mistake: 'A register can hold a name',
        head: 'You chose C, but `t0` holds an address.',
        text: 'A register holds only a number. The name is for people. When the program is built, an address takes the place of the name `price` in line 8.'},
    ],
    none: {head: 'The register `t0` holds an address, as in B.', text: 'Line 8 finds out where the place `price` is. The 250 stays in memory until line 9 loads the number.'},
  },
  run: 'Choose Run. The page then shows the registers and the memory at the end.',
  follow: 'Choose Step once. Compare `t0` with the address in the Memory table. Then choose Step again, and see what `t1` holds.',
  why: [
    'After line 8 the number in `t0` was the address in the Memory table. So the table names `t0` in its last column. A register that holds an address points to that place.',
    'Line 9 went to that place and copied the 250 to the register `t1` as well. The brackets mean: use the number in `t0` as an address. The 0 is a distance, so line 9 loads from exactly that address.',
  ],
  tries: ['Change the 250 in line 3 to another number. Does the number in `t0` change, or the number in `t1`? Decide first, then run the program.'],
  takeaway: 'Use `la` to get an address, and use `ld` to get the number at that address.',
  fix: {
    goal: ['A machine holds 40 coins, and somebody puts in 5 more. The 40 is in memory, and the name `coins` marks its place. At the end `t2` should hold 45, the new number of coins. Instead `t2` holds a much larger number.'],
    program: program('coins', 40, `    la t1, coins
    addi t2, t1, 5`),
    registers: ['t1', 't2'],
    expect: {t2: 45},
    again: [
      {name: 'coins', set: {coins: [88]}, expect: {t2: 93}},
      {name: 'moved', address: 0x40000, expect: {t2: 45}},
    ],
    hints: [
      {phase: 'crash', source: String.raw`ld\s+\w+,\s*\d*\(t0\)`, text: 'The program loads from the address in `t0` but nothing puts an address in `t0` here. Look at the `la` line: which register holds the address?'},
      {phase: 'crash', source: String.raw`\bld\b`, text: 'The program used a number as an address, and that number is not the address of a place in memory. Look at the register in brackets. What does that register hold when the line runs?'},
      {phase: 'registers', regs: {t1: 45}, text: 'The sum is right, but the sum is in `t1` and should be in `t2` instead.'},
      {phase: 'registers', source: String.raw`\bld\s+\w+\s*,\s*[1-9]\d*\(t1\)`, text: 'The number before the brackets is a distance in bytes, and not a number of coins. So this `ld` loads from another place. Load with 0 before the brackets, and then add the 5 coins.'},
      {phase: 'registers', regs: {t2: 40}, text: 'Now `t2` holds the 40 from memory, but the 5 new coins are missing.'},
      {phase: 'registers', regs: {t2: 5}, text: 'The program added 5 to a register that holds 0. Which register holds the 40?'},
      {phase: 'registers', source: String.raw`\bld\b`, text: 'The program loads from memory now, but `t2` is not 45. Which register gets the 40, and which register does the `addi` read?'},
      {phase: 'registers', text: 'The program added 5 to an address, because `t1` holds the address of the 40 and not the 40. The Memory table shows that `t2` now points to a place after the start of the 40. What has to happen before the `addi` runs?'},
      {phase: 'again', source: String.raw`^(?![^]*\bcoins\s*:)`, text: 'The page puts another number at `coins` to check your program, and that name is gone. Put the name back in front of the number.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The number 45 is right for 40 coins only. The page put 88 at `coins` and your answer did not follow. Let the program load the number from memory.'},
    ],
    general: 'The register `t1` holds the address of the 40. The program has to load the number at that address before it can add 5.',
    solution: {change: [['addi t2, t1, 5', 'ld t1, 0(t1)\n    addi t2, t1, 5']],
      why: 'The `ld` puts the number itself in `t1` in place of its address, and 5 is added to that number.'},
    pass: 'The program now loads the number first, and then adds 5 to the number. The page also put 88 coins in memory, and the sum was right again.',
  },
};
