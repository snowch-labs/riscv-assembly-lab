// SPDX-License-Identifier: MIT
import {asm, ENDING, WRITE} from '../system.mjs';

const DATA = asm`
# The message
.section .rodata
message:
    .ascii "Hi from RISC-V!\n"
.equ length, . - message

.text
.globl _start
`;
const SHOW = `    # Show the message
    li a0, 1
    la a1, message
    li a2, length
    li a7, ${WRITE}
    ecall
`;

export default {
  id: '1.4',
  folder: 'lesson-4',
  title: 'Where a program starts',
  objective: 'Find the first instruction that runs.',
  intro: [
    'This is the program from lesson 1.1 again. It has 20 lines, and the processor has to begin at one of them.',
    'Two lines hold a name with a colon after it. That is a label. A label gives a name to a place in the program.',
  ],
  program: DATA + '_start:\n' + SHOW + '\n' + ENDING,
  action: 'step',
  output: true,
  registers: [],
  question: {
    text: 'Which line does the processor run first?',
    choices: [
      {value: 'Line 4', line: 4,
        mistake: 'A program runs from the top of the file',
        head: 'You chose line 4, but line 11 runs first.',
        text: 'Line 4 is text to show, not an instruction. The processor begins at the label `_start` and not at the top of the file.'},
      {value: 'Line 8', line: 8,
        mistake: 'The line that mentions the start is run',
        head: 'You chose line 8, but line 11 runs first.',
        text: 'Line 8 names the start, but it is a note for the tools that build the program. The processor never sees it.'},
      {value: 'Line 11', line: 11, right: true,
        head: 'You chose line 11. That is right.',
        text: 'It is the first instruction below the label `_start` and that is where the processor begins.'},
    ],
    none: {head: 'Line 11 runs first.', text: 'It is the first instruction below the label `_start` and that is where the processor begins.'},
  },
  run: 'Choose Step once. The page says which line ran.',
  why: [
    'The program begins at the label `_start` on line 9. The first instruction below it is on line 11.',
    'The lines above the label are not instructions. Line 4 is text. Line 7 says that instructions come next. Line 8 lets the tools that build the program find the label.',
    'The name has to be exactly `_start` because the tools look for that name.',
  ],
  tries: ['Add the line below just above the label on line 9. Then step through the whole program. Does your new line ever run?', {code: '    li a0, 5'}],
  takeaway: 'A program begins at its start label, wherever that is in the file.',
  fix: {
    goal: ['This program should show the message. It ends without showing anything.'],
    program: DATA + SHOW + '\n_start:\n' + ENDING,
    expect: {out: 'Hi from RISC-V!'},
    hints: [
      {phase: 'build', message: 'already defined', text: 'The label `_start` is there twice. A name can mark only one place. Which of the two is in the wrong place?'},
      {phase: 'build', message: "_start' not defined", source: String.raw`^(?![^]*_start\s*:)`, text: 'The label `_start` is gone and the tools cannot find the beginning. Put it back, in a better place.'},
      {phase: 'crash', text: 'The processor began where there are no instructions. The label belongs below line 7, which says that instructions come next.'},
      {phase: 'output', text: 'The lines that show the message did not all run. Choose Step once. Which line ran first? Which lines did it leave out?'},
    ],
    general: 'Choose Step once and see which line runs first. Which lines should come after the start?',
    pass: 'The processor begins at the label, and now the lines that show the message come after it.',
  },
};
