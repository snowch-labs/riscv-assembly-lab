// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'in-memory',
  title: 'Keep a very large number in memory',
  objective: 'See why a program does not always use `li` for a number.',
  intro: [
    'A register has 64 bits. A `lui` and an `addi` together can load a number of 32 bits. What does the assembler do with an `li` that needs more bits?',
    'The program loads the same number in two ways: with the `li` on line 9, and from memory on lines 10 and 11.',
  ],
  program: asm`
.data
big:
    .dword 1234567890123456

.text
.globl _start
_start:
    # Two ways to load it
    li t0, 1234567890123456
    la t1, big
    ld t2, 0(t1)

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  instructions: true,
  whole: true,
  question: {
    line: 9,
    text: 'How many instructions does the processor get for the `li` on line 9?',
    choices: [
      {value: 'A', label: 'One, with the whole number in it',
        mistake: 'A larger number makes a larger instruction',
        head: 'You chose A, but the processor gets six.',
        text: 'Every instruction here has 32 bits, so a number of 64 bits cannot be in one. The assembler builds the number piece by piece.'},
      {value: 'B', label: 'Two, a `lui` and an `addi`',
        mistake: 'Two instructions are enough for every number',
        head: 'You chose B, but the processor gets six.',
        text: 'A `lui` and an `addi` give you 32 bits at most. For more bits the assembler shifts to the left and adds the next piece.'},
      {value: 'C', label: 'More than two', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The processor gets six instructions. After the first two the assembler shifts to the left and adds the next piece.'},
    ],
    none: {head: 'The processor gets six instructions, as in C.', text: 'After the first two the assembler shifts to the left and adds the next piece.'},
  },
  run: 'Choose Run. The page then shows the registers, and a table with the number of each instruction.',
  follow: 'Choose Step three times. In the table, count the rows of line 9 and the rows of lines 10 and 11.',
  why: [
    'For line 9 the assembler also uses the instruction `slli` for a shift to the left. This makes room on the right, and the next `addi` fills the room.',
    'From memory the number takes three instructions: two for the address and one for the load. Every number of 8 bytes takes these three, whatever its size.',
  ],
  tries: ['Change the number on line 9 to 4294967296, which is a 1 and then 32 zeros in binary. How many rows does line 9 have now? Decide first, then run the program.'],
  takeaway: 'A program can keep its large numbers in memory, and load them with one `ld` each.',
  fix: {
    goal: ['The number of seconds since 1970 is at `time` in memory. This program should add one day, 86400 seconds, and leave the answer in `t2` at the end. The answer should be 5000086400. Instead `t2` holds 705119104.'],
    program: asm`
.data
time:
    .dword 5000000000

.text
.globl _start
_start:
    # Load the seconds
    la t0, time
    lw t1, 0(t0)

    # Add one day
    li t2, 86400
    add t2, t1, t2

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    memory: true,
    expect: {t2: 5000086400},
    again: [
      {name: 'small', set: {time: [1000]}, expect: {t2: 87400}},
      {name: 'large', set: {time: ['1234567890123456']}, expect: {t2: '1234567890209856'}},
      {name: 'moved', address: 0x40000, expect: {t2: 5000086400}},
    ],
    hints: [
      {phase: 'crash', text: 'The program used an address where it has no memory. Look at the register in brackets. Does that register hold the address of `time` when the line runs?'},
      {phase: 'registers', source: String.raw`\blwu?\b`, regs: {t2: 705119104}, text: 'Compare `t1` with the number in memory. The two are not the same. How many bytes does the number at `time` have, and how many does the load take?', more: 'An `lw` and an `lwu` load 4 bytes. The number at `time` has 8 bytes. Which load takes all of them?'},
      {phase: 'registers', regs: {t2: 86400}, text: 'The program adds the day to 0. Does `t1` hold the seconds before the `add` runs?'},
      {phase: 'registers', regs: {t2: 5000000000}, text: 'The load is right now, but the day is not added.'},
      {phase: 'again', source: String.raw`^(?![^]*\btime\s*:)`, text: 'The page puts other numbers at `time` to check your program, and that name is gone. Put the name back in front of the number.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The answer is right for this time only. The page put other numbers at `time` and the answer did not follow. Let the program load the number from memory.'},
    ],
    general: 'Load all 8 bytes of the number at `time` and then add 86400 to that number.',
    solution: {change: [['lw t1', 'ld t1']],
      why: 'The number at `time` needs more than 4 bytes, and an `ld` loads 8.'},
    pass: 'The program loads the whole number. The page also tried a small number and a much larger one.',
  },
};
