// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'call-function',
  title: 'Call a function with a value',
  objective: 'Give a function a number, and use its answer.',
  intro: [
    'A function is a part of a program that does one job and has a name. Other parts of the program can use it as often as they like. The instruction `call` jumps to a function, and `ret` goes back to the line after the call.',
    'The program has to put the number where the function looks for it. By agreement that is the register `a0` and the function leaves its answer in `a0` too.',
  ],
  program: asm`
.text
.globl _start
_start:
    li a0, 3
    call triple
    call triple
    mv t1, a0

${ENDING}
# Makes the number in a0
# three times as large
triple:
    add t0, a0, a0
    add a0, a0, t0
    ret
`,
  action: 'run',
  stepIn: 'why',
  whole: true,
  registers: ['a0', 't1'],
  question: {
    line: 7,
    text: 'The program calls `triple` two times. What does `t1` hold when line 7 has run?',
    choices: [
      {value: 'A', label: '3',
        mistake: 'A function works on a copy, so the caller keeps its number',
        head: 'You chose A, but `t1` holds 27.',
        text: 'There is only one register `a0` and the function changes the number in it.'},
      {value: 'B', label: '9',
        mistake: 'Each call starts again from the first number',
        head: 'You chose B, but `t1` holds 27.',
        text: 'The first call left 9 in `a0` and nothing put the 3 back. So the second call got the 9.'},
      {value: 'C', label: '27', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The first call left 9 in `a0` and the second call made it three times as large again.'},
    ],
    none: {head: 'The register `t1` holds 27, as in C.', text: 'The first call left 9 in `a0` and the second call made it three times as large again.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step until the program ends. Watch where the program goes at each `call` and at each `ret` line.',
  why: [
    'The answer of the first call was already in `a0` when the second call began. So the second call used it.',
    {head: 'What the two instructions do'},
    {table: {head: ['Instruction', 'What it does'], rows: [['`call`', 'Puts the address of the next line in the register `ra` and jumps to the function'], ['`ret`', 'Jumps to the address in `ra`']]}},
    'The name `ra` is short for return address, and `ret` for return. A function with more than one value gets the first in `a0` and the second in `a1` and so on. The eighth is in `a7` then.',
  ],
  tries: ['Add a third line that calls `triple` after line 6. What will `t1` hold at the end? Decide first, then run the program.'],
  takeaway: 'Put the value in `a0` and call the function. Its answer comes back in `a0` too.',
  fix: {
    goal: ['This program should call the function `square` with 6 and copy the answer to `t1` at the end. The answer should be 36, because 6 times 6 is 36. Instead `t1` holds 6.'],
    program: asm`
.text
.globl _start
_start:
    li a0, 6
    call square
    mv t1, a0

${ENDING}
# Multiplies the number in a0
# by itself
square:
    mul t0, a0, a0
    ret
`,
    registers: ['a0', 't0', 't1'],
    expect: {t1: 36},
    again: [
      {name: 'other', register: 'a0', from: 6, to: 9, expect: {t1: 81}},
      {name: 'negative', register: 'a0', from: 6, to: -4, expect: {t1: 16}},
    ],
    hints: [
      {phase: 'crash', source: String.raw`^(?![^]*\bret\b)`, text: 'The function has no `ret` now, so the program ran on past its last line. Put the `ret` back at the end of the function.'},
      {phase: 'endless', text: 'The program goes round and round. Does a line inside the function call the same function again?'},
      {phase: 'registers', regs: {t1: 6}, text: 'The function works out 36, but look at the register where it leaves the 36. Where does the rest of the program look for the answer?'},
      {phase: 'registers', regs: {t1: 0}, text: 'The register `t1` got an empty register. Which register holds the 36 when the function ends?'},
      {phase: 'registers', regs: {t1: 12}, text: 'The number is added to itself now. A square is the number times itself.'},
      {phase: 'registers', regs: {t1: 1296}, text: 'The function ran two times, so it multiplied the 36 by itself. One call is enough.'},
      {phase: 'again', text: 'The answer is right for 6 only. The page put other numbers in `a0` and the answer did not follow. Let the function work out the answer from `a0` each time.'},
      {phase: 'pass', source: String.raw`\bmv\s+t1\s*,\s*t0\b|\badd\w*\s+t1\s*,\s*(?:t0|x0\s*,\s*t0)\b`, text: 'The number is right. But the program reads `t0` now, and by agreement an answer is in `a0` when a function ends. Can you change the function, so that the first program works as it was?'},
    ],
    general: 'By agreement a function leaves its answer in `a0` for the program that called it. Step through the function and see which register changes.',
    solution: {change: [['mul t0, a0, a0', 'mul a0, a0, a0']],
      why: 'The program looks for the answer in `a0` so the function has to leave it there.'},
    pass: 'The function leaves its answer where the program looks for it. The page also tried 9 and a number below 0.',
  },
};
