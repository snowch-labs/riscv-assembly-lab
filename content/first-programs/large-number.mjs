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
    'The word `li` puts a number in a register. The number in this program is a large one.',
    'The processor cannot read your text. A tool called the assembler reads the text first, and makes the instructions that the processor runs.',
  ],
  program: program('li t0, 4097'),
  focus: [5],
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  runTo: {line: 5},
  registers: ['t0'],
  // The table shows what the assembler made of each line. Chapter 1 has no addresses yet, so it has only the words.
  instructions: 'lines',
  question: {
    line: 5,
    text: 'How many instructions does the assembler make from line 5?',
    choices: [
      {value: '1', label: '1',
        mistake: 'One line of a program is always one instruction',
        head: 'You chose 1, but there are 2.',
        text: 'The number is too large for one instruction. The first instruction puts 4096 in `t0` and the second adds 1.'},
      {value: '2', label: '2', right: true,
        head: 'You chose 2. Your guess is right.',
        text: 'The number is too large for one instruction. The first instruction puts 4096 in `t0` and the second adds 1.'},
      {value: 'none', label: 'None. The number is too large, so the assembler stops',
        mistake: 'A number that does not fit one instruction cannot be used',
        head: 'You chose none, but there are 2.',
        text: 'The number is too large for one instruction, so the assembler uses two. The first instruction puts 4096 in `t0` and the second adds 1.'},
    ],
    none: {head: 'There are 2.', text: 'The number is too large for one instruction. The first instruction puts 4096 in `t0` and the second adds 1.'},
  },
  run: 'Choose Run to line 5. The page runs the program and says how many instructions line 5 is. The table What the processor gets shows them.',
  follow: 'Choose Step until `t0` holds 4097. Each Step runs one instruction, and the table marks the one that runs next. Watch `t0` between the two instructions of line 5.',
  why: [
    'You wrote one line, and the processor never gets an `li` at all. The assembler made two instructions from line 5, a `lui` and an `addiw` after it. The processor ran them one at a time.',
    'The `lui` ran first, and `t0` held 4096. The name is short for load upper immediate, because it loads the upper part of a number, in steps of 4096. Then the `addiw` added the 1 that was missing. Here an `addiw` does what an `addi` does.',
    'Why not one `addi` that adds 4097 to 0? An `addi` has room for a number from -2048 to 2047 only, and lesson {number-inside} shows why. A small number fits, so for 3 the assembler makes one `addi` that adds 3 to 0.',
  ],
  tries: ['Change 4097 to 2047 and step through the program again. Then try 2048. How many rows does line 5 have in the table each time, and what does `t0` hold after the first one?'],
  takeaway: 'The processor runs instructions, not the lines you write. The assembler makes the instructions from your lines, and one line can become more than one.',
  fix: {
    goal: ['Line 8 should add 3000 to the number in `t0` and put the answer in `t1` but the assembler stops at line 8. So nothing runs. The answer should be 3500.'],
    program: asm`
.text
.globl _start
_start:
    # A number
    li t0, 500

    # Add 3000 to the number
    addi t1, t0, 3000

${ENDING}`,
    registers: ['t0', 't1'],
    expect: {t0: 500, t1: 3500},
    again: [{name: 't0', register: 't0', from: 500, to: 700, expect: {t0: 700, t1: 3700}}],
    hints: [
      {phase: 'build', message: '^illegal operands', source: String.raw`\bli\b.*\b3000\b[^]*\baddi\b.*,\s*3000\b`, text: 'The 3000 is in a register already, and an `addi` cannot add a register. Which instruction adds two registers?'},
      {phase: 'build', message: '^illegal operands', source: String.raw`\b3,000\b`, text: 'A comma separates the registers and numbers of an instruction, so write 3000 without a comma.'},
      {phase: 'build', message: '^illegal operands', source: String.raw`\bli\b.*\b3000\b[^]*\badd\b.*,\s*3000\b`, text: 'The 3000 is in a register already. Name that register at the end of the `add` line, in place of the number.'},
      {phase: 'build', message: '^illegal operands', source: String.raw`\badd\b.*,\s*3000\b`, text: 'An `add` takes registers only, and 3000 is a number. How did the example get a large number into a register? Do the same on a new line above the one that adds.'},
      {phase: 'build', message: '^illegal operands', source: String.raw`\baddi\b.*,\s*[ast]\d+\s*\n`, text: 'An `addi` takes a number at its end, and there is a register now. Which instruction adds two registers?'},
      {phase: 'build', message: '^illegal operands', source: String.raw`\baddi\b.*\d{4}`, text: 'An `addi` has no room for 3000. How did the example get a large number into a register? Do the same on a new line above the one that adds. Then the program only has to add two registers.'},
      {phase: 'registers', regs: {t1: 2547}, text: 'The assembler accepts 2047, but 2047 is not enough. There are still 953 to add, on a new line after the `addi` line.'},
      {phase: 'registers', wrong: ['t0'], text: 'The 500 in `t0` is lost. Load the 3000 into a register that nothing else uses.'},
      {phase: 'registers', regs: {t1: 3000}, text: 'Now 3000 is in `t1` but the number in `t0` has not been added to it.'},
      {phase: 'registers', regs: {t1: 500}, text: 'Nothing has been added to the 500 yet. Which register holds the 3000?'},
      {phase: 'registers', regs: {t1: 0}, text: 'Nothing is in `t1` yet. Put the answer in that register.'},
      {phase: 'registers', regs: {t1: 3000 * 4096 + 500}, text: 'With `lui` the number counts in steps of 4096. So 3000 is far too much here.'},
      {phase: 'again', text: 'The answer 3500 is right for 500 only. The page put 700 in `t0` and the answer did not follow. Let the processor add.'},
    ],
    general: 'Two things have to happen. The 3000 has to get into a register, and then it has to be added to the number that `t0` holds.',
    solution: {change: [['addi t1, t0, 3000', 'li t2, 3000\n    add t1, t0, t2']],
      why: 'An `li` can put any number in a register, and then `add` needs only registers.'},
    pass: 'An `addi` has no room for 3000, so the addition took one more instruction.',
  },
};
