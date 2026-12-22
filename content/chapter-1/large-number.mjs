// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const program = line => asm`
.text
.globl _start
_start:
    # Put a number in a register
    ${line}

${ENDING}`;

export default {
  id: '1.3',
  folder: 'lesson-3',
  title: 'Load a large number',
  objective: 'See what the assembler makes of one line.',
  intro: [
    'In lesson 1.2, the way to put a number in a register was to add it to 0. There is a shorter way to write that. The name `li` is short for load immediate, which means: put this number in this register.',
    'The processor cannot read your text. A tool called the assembler reads it first, and makes the instructions that the processor runs.',
  ],
  program: program('li t0, 4097'),
  action: 'step',
  registers: ['t0'],
  question: {
    line: 5,
    text: 'How many instructions does the assembler make from this line?',
    choices: [
      {value: '1', label: '1',
        mistake: 'One line of a program is always one instruction',
        head: 'You chose 1, but there are 2.',
        text: 'The number is too large for one instruction. The first puts 4096 in `t0` and the second adds 1.'},
      {value: '2', label: '2', right: true,
        head: 'You chose 2. That is right.',
        text: 'The number is too large for one instruction. The first puts 4096 in `t0` and the second adds 1.'},
    ],
    none: {head: 'There are 2.', text: 'The number is too large for one instruction. The first puts 4096 in `t0` and the second adds 1.'},
  },
  run: 'Choose Step until `t0` holds 4097. Count the steps. Each time, the page says which line ran.',
  why: [
    'Line 5 took two steps, because the assembler made two instructions from it.',
    'The number in an `addi` has to be from -2048 to 2047. There is no room for a larger one. So for 4097 the assembler used `lui` first, which can load 4096. A second instruction added the 1 that was missing, much as `addi` would.',
    'A small number needs only one instruction. For 3, the assembler makes the same `addi` that you saw in lesson 1.2.',
  ],
  tries: ['Change 4097 to 2047 and step through it again. Then try 2048. How many steps does line 5 take each time?'],
  takeaway: 'One line of your program can become more than one instruction.',
  fix: {
    goal: ['This program should make `t0` hold 4097. The assembler stops at line 5, so nothing runs.'],
    program: program('addi t0, x0, 4097'),
    expect: {t0: 4097},
    hints: [
      {phase: 'build', message: '^illegal operands', source: String.raw`\baddi\b`, text: 'One `addi` is still too small for this number. What can you write so that the assembler uses two instructions?'},
      {phase: 'registers', regs: {t0: 2047}, text: 'The assembler accepts 2047, but the goal is 4097. What can you write so that the assembler uses two instructions?'},
      {phase: 'registers', regs: {t0: 4096}, text: 'Now `t0` holds 4096. One more instruction can add the 1 that is missing.'},
      {phase: 'registers', regs: {t0: 1}, source: String.raw`\blui\b`, text: 'Now `t0` holds 1, so the 4096 is lost. A line that reads `x0` starts from 0 again. The last line should go on from the number that `t0` holds.'},
      {phase: 'registers', regs: {t0: 4097 * 4096}, text: 'With `lui` the number counts in steps of 4096. So 1 is enough to load 4096.'},
    ],
    general: 'One `addi` cannot hold 4097. Look at how the example loaded it.',
    pass: 'A number that is too large for one instruction needs more than one.',
  },
};
