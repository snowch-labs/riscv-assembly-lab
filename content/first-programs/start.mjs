// SPDX-License-Identifier: MIT
import {asm, ENDING, WRITE} from '../system.mjs';

const program = asm`
# The message
.section .rodata
message:
    .ascii "Hi from RISC-V!\n"
.equ length, . - message

.text
.globl _start
_start:
    # Show the message
    li a0, 1
    la a1, message
    li a2, length
    li a7, ${WRITE}
    ecall

${ENDING}`;

export default {
  id: 'start',
  title: 'Where a program starts',
  objective: 'Find the first instruction that runs.',
  intro: [
    'This program prints one line of text. The program has 20 lines, and the processor has to begin at one of them.',
    'A name with a colon after it is a label. A label gives a name to a place in the program, and this program has two.',
  ],
  program,
  focus: [3, 9],
  // This lesson teaches the last lines, so Step goes through them too.
  ending: true,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  runTo: {steps: 1, label: 'Run the first instruction'},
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
        text: 'Line 8 names the start, but only as a note for the tools that build the program. The processor never sees line 8.'},
      {value: 'Line 11', line: 11, right: true,
        head: 'You chose line 11. Your guess is right.',
        text: 'Line 11 is the first instruction below the label `_start` and the processor begins at that label.'},
    ],
    none: {head: 'Line 11 runs first.', text: 'Line 11 is the first instruction below the label `_start` and the processor begins at that label.'},
  },
  run: 'Choose Run the first instruction. The page stops the program after one instruction and says which line ran.',
  follow: 'Choose Step until the program ends. Which lines run, and which lines never run?',
  why: [
    'The program begins at the label `_start` on line 9. The first instruction below that label is on line 11.',
    'The lines above the label are not instructions. Line 4 is text. Line 7 says that instructions come next. Line 8 lets the tools that build the program find the label.',
    'The name has to be exactly `_start` because the tools look for that name.',
  ],
  tries: ['Add the line below just above the label on line 9. Then step through the whole program. Does your new line ever run?', {code: '    li a0, 5'}],
  takeaway: 'A program begins at its start label, wherever that label is in the file.',
  fix: {
    goal: ['This program should put 3 in `t0` and then add 4 to that number. At the end `t1` should hold 7, but the program leaves 4 in `t1` instead.'],
    program: asm`
.text
.globl _start
    addi t0, x0, 3
_start:
    addi t1, t0, 4

${ENDING}`,
    registers: ['t0', 't1'],
    expect: {t1: 7},
    again: [
      {name: 't0', register: 't0', from: 3, to: 10, expect: {t1: 14}},
    ],
    hints: [
      {phase: 'build', message: 'already defined', text: 'The program has the label `_start` twice. A label can mark only one place. One of the two labels stands below a line that should run. Take that label out.'},
      {phase: 'build', message: "_start' not defined", source: String.raw`^(?![^]*_start\s*:)`, text: 'The label `_start` is gone and the tools cannot find the beginning. Put the label back, right above the first line that should run.'},
      {phase: 'crash', text: 'The program ran past its last line. Is the label above every instruction, and are the last three lines as they were?'},
      {phase: 'registers', regs: {t0: 0, t1: 4}, text: 'The line that puts 3 in `t0` did not run. The program begins at the label `_start` here. Which lines should stand below that label?'},
      {phase: 'registers', regs: {t0: 3, t1: 0}, text: 'Now 3 is in `t0` but nothing was added to it. Which instruction did not run?'},
      {phase: 'again', text: 'The answer is 7, but it does not come from the number in `t0` now. Leave both `addi` lines as they were. Only the start is in the wrong place.'},
    ],
    general: 'Choose Step once and see which line runs first. The program begins at the label `_start` wherever that label stands. Which lines should stand below that label?',
    solution: {change: [['    addi t0, x0, 3\n_start:\n', '_start:\n    addi t0, x0, 3\n']],
      why: 'The processor begins at the label, so both `addi` lines have to stand below the label.'},
    pass: 'The processor begins at the label, and now both `addi` lines come after it.',
  },
};
