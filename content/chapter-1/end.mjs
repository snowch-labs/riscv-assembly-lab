// SPDX-License-Identifier: MIT
import {asm, ENDING, EXIT} from '../system.mjs';

const program = ending => asm`
.text
.globl _start
_start:
    # Add two numbers
    li t0, 7
    li t1, 5
    add t2, t0, t1

${ending}`;

export default {
  id: '1.6',
  folder: 'lesson-6',
  title: 'End a program',
  objective: 'Ask the system to end the program.',
  intro: [
    'Every program so far has had the same last lines. They ask the system to end the program. The system is the software that starts programs and does jobs for them.',
    `Line 11 says which job you want. The number ${EXIT} in \`a7\` means: end this program. Line 10 puts 0 in \`a0\` and that is the exit status. The system passes it on to whatever started the program. An exit status of 0 means that all went well.`,
    'Line 12 makes the request. The name `ecall` is short for environment call.',
  ],
  program: program(ENDING),
  action: 'run',
  output: true,
  registers: ['t2', 'a0', 'a7'],
  status: true,
  question: {
    line: 12,
    text: 'The sum, 12, is in `t2` now. What will Output show when this line has run?',
    choices: [
      {value: 'A', output: '12',
        mistake: 'An answer in a register is shown by itself',
        head: 'You chose A, but Output stays empty.',
        text: 'The 12 is in a register, inside the processor. It shows in Output only if the program asks for that, as in lesson 1.1.'},
      {value: 'B', output: '0',
        mistake: 'The exit status is printed',
        head: 'You chose B, but Output stays empty.',
        text: 'The 0 goes to the system, as the exit status. It is not text to show.'},
      {value: 'C', label: 'Nothing', right: true,
        head: 'You chose C. That is right.',
        text: 'This program asks for one thing only: to end. It never asks to show anything.'},
    ],
    none: {head: 'Output shows nothing, as in C.', text: 'This program asks for one thing only: to end. It never asks to show anything.'},
  },
  run: 'Choose Run. Look at Output and at the exit status.',
  why: [
    'The program worked out 12, and `t2` still holds it. You can see it here because this page shows you the registers. Output shows only what a program asks the system to show.',
    'Then the program asked to end. The system read `a0` to get the exit status. Other programs can read that number to find out how this one went.',
  ],
  tries: ['Change the 0 on line 10 to 3 and run it again. What is the exit status now?'],
  takeaway: 'A program ends because it asks the system to end it.',
  fix: {
    goal: ['This program should leave 12 in `t2` and end with exit status 0. It does not end as it should, and the system has to stop it.'],
    program: program(ENDING.replace('    ecall\n', '')),
    expect: {t2: 12},
    again: [
      {name: 't0', register: 't0', from: 7, to: 19, expect: {t2: 24}},
    ],
    hints: [
      {phase: 'crash', source: String.raw`\becall\b[^]*\bli\s+a7`, text: 'The request came too early. It reads `a7` at the moment it runs. So the lines that fill `a0` and `a7` have to come before it.'},
      {phase: 'crash', source: String.raw`\becall\b`, text: 'The request did not end the program. Compare `a7` with the number that means: end this program.'},
      {phase: 'crash', text: 'The program ran on past its last line. Lines 10 and 11 only put numbers in registers. Which instruction makes the request?'},
      {phase: 'status', text: 'The program asked to end, but the exit status is not 0. Look at line 10.'},
      {phase: 'registers', text: 'The ending works now. But `t2` should hold 12, as line 7 worked out to begin with.'},
      {phase: 'again', text: 'The ending works now. But `t2` should come from line 7, which adds the two registers.'},
    ],
    general: 'Compare the last lines with the example. What makes the request?',
    pass: 'The program sets up its request first, and then makes it.',
  },
};
