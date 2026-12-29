// SPDX-License-Identifier: MIT
import {asm, ENDING, WRITE} from '../system.mjs';

const PART = '.section .rodata';

export default {
  id: 'read-only',
  title: 'Memory that may only be read',
  objective: 'See Linux end a program that stores into memory that it may only read.',
  intro: [
    'Linux loads a program in pieces, and sets a rule for the pages of each piece. The instructions and `.rodata` may be read but not changed.',
    'This program tries to change the first letter of a text in `.rodata` all the same.',
  ],
  program: asm`
${PART}
text: .ascii "hi\n"

.text
.globl _start
_start:
    la t0, text
    li t1, 'H'
    sb t1, 0(t0)
    li a0, 1
    mv a1, t0
    li a2, 3
    li a7, ${WRITE}
    ecall

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  output: true,
  traps: true,
  hex: true,
  registers: ['t0', 't1'],
  question: {
    line: 9,
    until: 'crash',
    text: 'The store on line 9 tries to change a byte of `.rodata` here. What happens?',
    choices: [
      {value: 'A', label: 'Output shows Hi',
        mistake: 'A program may change all of its memory',
        head: 'You chose A, but Linux ended the program on line 9.',
        text: 'The page of `text` may only be read. The store gave a trap, and Linux ended the program.'},
      {value: 'B', label: 'Linux mends the trap, and Output shows Hi',
        mistake: 'Linux mends every page fault',
        head: 'You chose B, but Linux ended the program on line 9.',
        text: 'Linux mends a page fault only where the program may do what it tried. Here the program may not store.'},
      {value: 'C', label: 'Linux ends the program on line 9', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The store gave a page fault. Linux saw that the program may only read that page, and ended it.'},
    ],
    none: {head: 'Linux ended the program on line 9.', text: 'The store gave a page fault. Linux saw that the program may only read that page, and ended it.'},
  },
  run: 'Choose Run. Look at the table Traps, and compare its address with `t0` under Registers.',
  follow: 'Choose Step to go one line at a time. Watch the table Traps when the `sb` runs.',
  why: [
    'The store on line 9 gave a page fault, cause 15, at the address of `text` here. The processor checks the rule of a page on every load and store.',
    'This page was there already, but its rule says read only. A new page would not help, so Linux did not mend the fault.',
    'Linux ended the program with signal 11, which is called a segmentation fault. A store to an address where the program has no memory ends the same way.',
    'So the bytes of a program\'s instructions and of `.rodata` stay as they were built.',
  ],
  tries: ['Put a # at the start of line 9. What does Output show now? Decide first, then run the program.'],
  takeaway: 'A store into memory that the program may only read ends the program. Linux mends a page fault only where the program may do what it tried.',
  fix: {
    goal: ['This program should turn the first letter of the word into a capital, and then write the word. Linux ends it. Change where the word is kept, so that the program may change it.', {code: 'Rain'}],
    program: asm`
${PART}
word: .asciz "rain\n"

.text
.globl _start
_start:
    la t0, word
    lbu t1, 0(t0)
    addi t1, t1, -32
    sb t1, 0(t0)
    li a0, 1
    mv a1, t0
    li a2, 5
    li a7, ${WRITE}
    ecall

${ENDING}`,
    expect: {out: 'Rain'},
    again: [{name: 'other', set: {word: {bytes: [...'snow\n'].map(letter => letter.charCodeAt(0))}}, expect: {out: 'Snow'}}],
    hints: [
      {phase: 'build', message: 'unknown pseudo-op|junk at end', text: 'The assembler does not know the line above the word. A part of a program starts with a line such as `.data` here.'},
      {phase: 'crash', source: String.raw`^\s*\.section\s+\.rodata\b[^]*\bword\s*:`, text: 'Linux ended the program at the `sb` here, with a page fault. The word stands in `.rodata` here, which may only be read. Which part holds data that a program may change?',
        more: 'Change the line above the word to `.data` here. Then the word lies in data that the program may change.'},
      {phase: 'crash', text: 'Linux ended the program. Look at the table Traps: which instruction gave the trap, and at which address?'},
      {phase: 'output', out: '^rain', text: 'Output shows the word as it was. Keep the lines that change the first letter.'},
      {phase: 'output', text: 'Output should show the word with a capital first letter. Change only the line above the word, and leave the other lines as they are.'},
      {phase: 'again', text: 'The page put another word in place of rain, and Output did not follow. Let the program change the word in memory, and do not type it.'},
    ],
    general: 'The data that a program may change belongs in `.data` here. Change the line above the word to `.data` here, and leave the rest as it is. Output should show exactly this:',
    solution: {change: [[`${PART}\nword`, '.data\nword']], why: 'The pages of `.data` may be changed, so Linux mends the page fault of the store, and the store runs again.'},
    pass: 'The word is in `.data` now, where the program may change it.',
  },
};
