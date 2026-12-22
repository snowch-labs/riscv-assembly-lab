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
  id: 'large-number',
  title: 'Load a large number',
  objective: 'See what the assembler makes of one line.',
  intro: [
    'You have used `li` to put small numbers in registers. This time the number is larger.',
    'The processor cannot read your text. A tool called the assembler reads it first, and makes the instructions that the processor runs.',
  ],
  program: program('li t0, 4097'),
  action: 'step',
  stepOnly: true,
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
      {value: 'none', label: 'None. The number is too large, so the assembler stops',
        mistake: 'A number that does not fit one instruction cannot be used',
        head: 'You chose none, but there are 2.',
        text: 'The number is too large for one instruction, so the assembler uses two. The first puts 4096 in `t0` and the second adds 1.'},
    ],
    none: {head: 'There are 2.', text: 'The number is too large for one instruction. The first puts 4096 in `t0` and the second adds 1.'},
  },
  run: 'Choose Step until `t0` holds 4097. Count the steps. Each time, the page says which line ran.',
  why: [
    'Line 5 took two steps, because the assembler made two instructions from it.',
    'The number in an `addi` has to be from -2048 to 2047. There is no room for a larger one. So for 4097 the assembler used `lui` first. The name is short for load upper immediate, and it can load 4096. A second instruction added the 1 that was missing, much as `addi` would.',
    'A small number needs only one instruction. For 3, the assembler makes the same `addi` that you saw in lesson {stepping}.',
  ],
  tries: ['Change 4097 to 2047 and step through it again. Then try 2048. How many steps does line 5 take each time?'],
  takeaway: 'One line of your program can become more than one instruction.',
  fix: {
    goal: ['This program should make `t0` hold 5000. The assembler stops at line 5, so nothing runs.'],
    program: program('addi t0, x0, 5000'),
    expect: {t0: 5000},
    hints: [
      {phase: 'build', message: '^illegal operands', source: String.raw`\baddi\b`, text: 'One `addi` is too small for this number. What can you write so that the assembler uses two instructions?'},
      {phase: 'registers', regs: {t0: 2047}, text: 'The assembler accepts 2047, but the goal is 5000. What can you write so that the assembler uses two instructions?'},
      {phase: 'registers', regs: {t0: 4097}, text: 'That is the number from the example. This program needs 5000.'},
      {phase: 'registers', regs: {t0: 4096}, text: 'Now `t0` holds 4096. One more instruction can add the 904 that is missing.'},
      {phase: 'registers', regs: {t0: 904}, source: String.raw`\blui\b`, text: 'Now `t0` holds 904, so the 4096 is lost. A line that reads `x0` starts from 0 again. The last line should go on from the number that `t0` holds.'},
      {phase: 'registers', regs: {t0: 5000 * 4096}, text: 'With `lui` the number counts in steps of 4096. So 1 is enough to load 4096.'},
    ],
    general: 'One `addi` cannot hold 5000. Which line of the example became two instructions?',
    pass: 'A number that is too large for one instruction needs more than one.',
  },
};
