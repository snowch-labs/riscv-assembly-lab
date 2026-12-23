// SPDX-License-Identifier: MIT
import {asm, ENDING, EXIT, WRITE} from '../system.mjs';

const program = (a, b, ending) => asm`
.text
.globl _start
_start:
    # Add two numbers
    li t0, ${a}
    li t1, ${b}
    add t2, t0, t1

${ending}`;
const CALL = '    ecall\n', BEYOND = 'The processor does not know that line 11 is the last one. It goes on to whatever comes after it, and that is not part of your program. It soon went wrong, and the program was stopped.';

export default {
  id: 'end',
  title: 'End a program',
  objective: 'Ask the system to end the program.',
  intro: [
    'Every program so far has ended with the same three lines. This one has only the first two of them, on lines 10 and 11. They put numbers in the registers `a0` and `a7` which are registers like the others.',
    'The page may speak of the system. That is the software that starts programs and does jobs for them.',
  ],
  program: program(7, 5, ENDING.replace(CALL, '')),
  action: 'run',
  output: true,
  registers: ['t2', 'a0', 'a7'],
  status: true,
  question: {
    line: 11,
    until: 'crash',
    text: 'This is the last line now. What happens after it?',
    choices: [
      {value: 'A', label: 'The program ends',
        mistake: 'A program ends where its text ends',
        head: 'You chose A, but the processor goes on.',
        text: BEYOND},
      {value: 'B', label: 'The processor goes on past it', right: true,
        head: 'You chose B. That is right.',
        text: BEYOND},
      {value: 'C', label: 'The program starts again from the top',
        mistake: 'A processor repeats a program for ever',
        head: 'You chose C, but the processor goes on.',
        text: BEYOND},
    ],
    none: {head: 'The processor goes on past it, as in B.', text: BEYOND},
  },
  run: 'Choose Run. The page says how the program ended.',
  why: [
    'The system stopped this program. A program has to ask it to end.',
    'The missing line is `ecall` and it makes that request. The name is short for environment call.',
    {list: [
      `The system reads \`a7\` to see which job you want. The number ${EXIT} means: end this program.`,
      'For this job it also reads `a0` and that is the exit status. The system passes it on to whatever started the program. An exit status of 0 means that all went well.',
    ]},
    `Lesson {first-program} used \`ecall\` twice. The first time, \`a7\` held ${WRITE} and that means: show this text. So the number in \`a7\` chooses the job.`,
  ],
  tries: ['Add this line at the end, and run the program again. What is the exit status? Does the sum in `t2` show in Output?', {code: '    ecall'}, 'Then change the 0 on line 10 to 3 and run it once more.'],
  takeaway: 'A program ends because it asks the system to end it.',
  fix: {
    goal: ['This program should leave 42 in `t2` and end with exit status 0. The lines are all here, but one is in the wrong place.'],
    program: program(20, 22, ENDING.replace(CALL, '').replace(/( *li a7)/, CALL + '$1')),
    expect: {t2: 42},
    again: [
      {name: 't0', register: 't0', from: 20, to: 30, expect: {t2: 52}},
      {name: 't1', register: 't1', from: 22, to: 50, expect: {t2: 70}},
    ],
    hints: [
      {phase: 'crash', source: String.raw`\becall\b[^]*\bli\s+a7`, text: 'The request came too early. The system reads `a7` when the request is made. So the lines that fill `a0` and `a7` have to come before it.'},
      {phase: 'crash', source: String.raw`\becall\b`, text: 'The request did not end the program. Compare `a7` with the number that means: end this program. Every program before this one has it in its last three lines.'},
      {phase: 'crash', text: 'The program ran on past its last line, because nothing makes the request. Which instruction does that? Below the lines that fill `a0` and `a7` is the place for it.'},
      {phase: 'status', source: String.raw`\becall\b[^]*\becall\b`, text: 'There are two requests now, and the first one still comes too early. The system puts its answer in `a0` and that is not 0. Keep only the request at the end.'},
      {phase: 'status', text: 'The program asked to end, but the exit status is not 0. Look at the number in `a0` when it asks.'},
      {phase: 'registers', text: 'The ending works now. But `t2` should hold 42, as line 7 worked out to begin with.'},
      {phase: 'again', text: 'The ending works now. But `t2` should come from line 7, which adds the two registers.'},
    ],
    general: 'The last three lines end the program. Which two registers have to be ready before `ecall` makes the request?',
    pass: 'The program sets up its request first, and then makes it.',
  },
};
