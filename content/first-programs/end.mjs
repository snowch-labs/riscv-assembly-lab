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
const CALL = '    ecall\n', BEYOND = 'The processor does not know that line 11 is the last one. It goes on past line 11, to whatever comes next in the memory of the computer. The program soon went wrong, and the system stopped it.';

export default {
  id: 'end',
  title: 'End a program',
  objective: 'Ask the system to end the program.',
  intro: [
    'Each program in this course ends with three lines. This program has only the first two, lines 10 and 11. Each of the two puts a number in a register. The registers `a0` and `a7` are registers like the others.',
    'The system is the software that starts programs and does jobs for them.',
  ],
  program: program(7, 5, ENDING.replace(CALL, '')),
  focus: [10, 11],
  // This lesson teaches the last lines, so Step goes through them too.
  ending: true,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  output: true,
  registers: ['t2', 'a0', 'a7'],
  status: true,
  question: {
    line: 11,
    until: 'crash',
    text: 'Line 11 is the last line now. What happens after line 11?',
    choices: [
      {value: 'A', label: 'The program ends',
        mistake: 'A program ends where its text ends',
        head: 'You chose A, but the processor goes on.',
        text: BEYOND},
      {value: 'B', label: 'The processor goes on past line 11', right: true,
        head: 'You chose B. Your guess is right.',
        text: BEYOND},
      {value: 'C', label: 'The program starts again from the top',
        mistake: 'A processor repeats a program for ever',
        head: 'You chose C, but the processor goes on.',
        text: BEYOND},
    ],
    none: {head: 'The processor goes on past line 11, as in B.', text: BEYOND},
  },
  run: 'Choose Run. The page says how the program ended.',
  follow: 'Choose Step until line 11 has run. Then choose Step again, and see where the processor goes.',
  why: [
    'The system stopped this program. A program has to ask the system to end it.',
    'The missing line is `ecall` and it makes the request. The name `ecall` is short for environment call. The environment is the system around your program, and `ecall` calls the system to do a job.',
    {list: [
      `The system reads \`a7\` to see which job you want. The number ${EXIT} means: end this program.`,
      'To end a program, the system also reads `a0` which holds the exit status. The system passes the exit status on to whatever started the program. An exit status of 0 means that all went well.',
    ]},
    `A program can ask for other jobs with \`ecall\` too. In \`a7\` the number ${WRITE} means: show this text. So the number in \`a7\` chooses the job.`,
  ],
  tries: ['Add the line below at the end, and run the program again. What is the exit status? Does the sum in `t2` show in Output?', {code: '    ecall'}, 'Then change the 0 on line 10 to 3 and run the program once more.'],
  takeaway: 'A program ends because it asks the system to end it.',
  fix: {
    goal: ['This program should leave 42 in `t2` and end with exit status 0. All the lines are here, but one line is in the wrong place.'],
    program: program(20, 22, ENDING.replace(CALL, '').replace(/( *li a7)/, CALL + '$1')),
    expect: {t2: 42},
    again: [
      {name: 't0', register: 't0', from: 20, to: 30, expect: {t2: 52}},
      {name: 't1', register: 't1', from: 22, to: 50, expect: {t2: 70}},
    ],
    hints: [
      {phase: 'crash', source: String.raw`\becall\b[^]*\bli\s+a7`, text: 'The request came too early. The system reads `a7` when the request is made. So the lines that fill `a0` and `a7` have to come before the request.'},
      {phase: 'crash', source: String.raw`\becall\b`, text: 'The request did not end the program. Compare `a7` with the number that means: end this program. Every program before this one has the right number in its last three lines.'},
      {phase: 'crash', text: 'The program ran on past its last line, because nothing makes the request. Which instruction makes a request? Put that instruction below the lines that fill `a0` and `a7` there.'},
      {phase: 'status', source: String.raw`\becall\b[^]*\becall\b`, text: 'There are two requests now, and the first one still comes too early. The system puts its answer in `a0` and that answer is not 0. Keep only the request at the end.'},
      {phase: 'status', text: 'The program asked to end, but the exit status is not 0. Look at the number in `a0` when the program makes its request.'},
      {phase: 'registers', text: 'The ending works now. But `t2` should hold 42, the sum that the `add` worked out.'},
      {phase: 'again', text: 'The ending works now. But `t2` should come from the `add` of the two registers.'},
    ],
    general: 'The last three lines end the program. Which two registers have to be ready before `ecall` makes the request?',
    solution: {change: [[`    ecall\n    li a7, ${EXIT}\n`, `    li a7, ${EXIT}\n    ecall\n`]],
      why: 'The system reads `a7` when the request is made, so the line that fills `a7` has to come first.'},
    pass: 'The program sets up its request first, and then makes it.',
  },
};
