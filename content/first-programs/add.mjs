// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const program = (a, b, line) => asm`
.text
.globl _start
_start:
    # Add two numbers
    li ${a}, 7
    li ${b}, 5
    ${line}

${ENDING}`;

export default {
  id: 'add',
  title: 'Add two numbers',
  objective: 'Add two registers and see which one changes.',
  intro: [
    'With `addi` the number to add is written in the line. Often both numbers are in registers already. Then you use `add` and name three registers. Two registers hold the numbers, and one gets the sum.',
    'Lines 5 and 6 put two numbers in registers first. The name `li` is short for load immediate. An `li` puts the number in its line, the immediate, in a register.',
  ],
  focus: [5, 6, 7],
  program: program('t0', 't1', 'add t2, t0, t1'),
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  question: {
    line: 7,
    text: 'Which registers does line 7 change?',
    choices: [
      {value: 'A', label: 'Only `t1` which becomes 12',
        mistake: 'The answer goes in the last register named, as in "add this to that"',
        head: 'You chose A, but the sum goes to the first register named.',
        text: 'The first register named is `t2` here. The other two registers are only read, so `t1` still holds 5.'},
      {value: 'B', label: 'Only `t2` which becomes 12', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The first register named gets the sum. The other two registers are only read.'},
      {value: 'C', label: 'All three, because the numbers leave `t0` and `t1` empty',
        mistake: 'Reading a register uses up its number',
        head: 'You chose C, but only one register changes.',
        text: 'Reading a register does not empty it. So `t0` still holds 7 and `t1` still holds 5.'},
    ],
    none: {head: 'Only one register changes, as in B.', text: 'The first register named gets the sum. The other two registers are only read.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step. Each time, one line runs. Which register does it change?',
  why: [
    'Line 7 only reads the registers `t0` and `t1` for the sum. Reading does not change a register, so both numbers are still there.',
    'The sum goes to `t2` because it is the first register in the line. An `addi` uses the same order.',
  ],
  tries: ['Change line 7 so that it adds `t0` to itself. What should the answer be? Decide first, then run the program.'],
  takeaway: 'The first register named gets the answer. The other registers keep their numbers.',
  fix: {
    goal: ['This program names the right registers in the wrong order. It should:', {list: [
      'keep the 7 in `t1` and the 5 in `t2`',
      'put the sum of 7 and 5 in `t0`',
    ]}],
    program: program('t1', 't2', 'add t1, t2, t0'),
    expect: {t1: 7, t2: 5, t0: 12},
    again: [
      {name: 't1', register: 't1', from: 7, to: 19, expect: {t1: 19, t2: 5, t0: 24}},
      {name: 't2', register: 't2', from: 5, to: 6, expect: {t1: 7, t2: 6, t0: 13}},
    ],
    hints: [
      {phase: 'registers', regs: {t1: 5}, text: 'The `add` changed `t1` because that register is named first. Which register should stand first to get the sum?'},
      {phase: 'registers', wrong: ['t1', 't2'], text: 'A register that should only be read has changed. An `add` changes the register that stands first. Which register should stand first here?'},
      {phase: 'registers', regs: {t0: 14}, text: 'The sum goes to the right place now. But 14 is 7 + 7, so the `add` reads `t1` twice.'},
      {phase: 'registers', regs: {t0: 10}, text: 'The sum goes to the right place now. But 10 is 5 + 5, so the `add` reads `t2` twice.'},
      {phase: 'again', fails: ['t1', 't2'], text: 'The number 12 is right for 7 and 5 only. The page put other numbers in the registers, and your answer did not follow. Let the processor add the two registers.'},
      {phase: 'again', fails: ['t1'], text: 'Nearly. The page put 19 in `t1` and your answer did not follow. Read `t1` itself, whatever number it holds.'},
      {phase: 'again', fails: ['t2'], text: 'Nearly. The page put 6 in `t2` and your answer did not follow. Read `t2` itself, whatever number it holds.'},
    ],
    general: 'The register that stands first after `add` gets the sum. The other two registers are only read.',
    solution: {change: [['t1, t2, t0', 't0, t1, t2']],
      why: 'The register that gets the sum stands first, and the two registers that are read stand after it.'},
    pass: 'The register that gets the sum comes first. The page also put other numbers in `t1` and `t2` and the sum was right each time.',
  },
};
