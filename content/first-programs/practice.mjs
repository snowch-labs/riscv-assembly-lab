// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const ANSWER = asm`
.text
.globl _start
_start:
    li t0, 30
    li t1, 12
    li t3, 8
    add t2, t0, t1
    add t2, t2, t3

${ENDING}`;

// Optional, so it does not count in the chapter's progress.
export default {
  id: 'more-practice',
  title: 'Write a whole program',
  objective: 'Optional. Start from an empty file.',
  intro: ['So far you have changed programs that were already there. This time the file is empty. Write every line, or look back at a lesson for the lines you do not remember.'],
  action: 'run',
  registers: ['t0', 't1', 't2', 't3'],
  answer: ANSWER,
  fix: {
    goal: ['Write a program that adds three numbers. It should:', {list: [
      'put 30 in `t0` and 12 in `t1`',
      'put 8 in `t3`',
      'put the sum of all three in `t2`',
      'end with exit status 0',
    ]}],
    program: '# Write your program here\n',
    expect: {t0: 30, t1: 12, t3: 8, t2: 50},
    again: [
      {name: 't0', register: 't0', from: 30, to: 19, expect: {t0: 19, t1: 12, t3: 8, t2: 39}},
      {name: 't1', register: 't1', from: 12, to: 6, expect: {t0: 30, t1: 6, t3: 8, t2: 44}},
      {name: 't3', register: 't3', from: 8, to: 100, expect: {t0: 30, t1: 12, t3: 100, t2: 142}},
    ],
    hints: [
      {phase: 'build', message: "_start' not defined", source: String.raw`^(?![^]*_start\s*:)`, text: 'The tools cannot find where the program begins. Every program in this chapter has the same three lines before its first instruction. Lesson {start} explains those three lines.'},
      {phase: 'crash', source: String.raw`\becall\b`, text: 'The program did not end by itself. Look at the numbers in `a0` and `a7` and compare them with lesson {end}.'},
      {phase: 'crash', text: 'The program ran past its last line. Lesson {end} shows how a program asks the system to end it.'},
      {phase: 'status', text: 'The program ended, but the exit status is not 0. Look at the number in `a0` when the program ends.'},
      {phase: 'registers', wrong: ['t0', 't1', 't3'], text: 'One of the three numbers is not where it should be at the end. Compare the registers with the goal.'},
      {phase: 'registers', regs: {t2: 0}, text: 'The three numbers are there. Nothing is in `t2` yet.'},
      {phase: 'again', text: 'The sum is right for these three numbers only. The page tried other numbers, and `t2` did not follow. Let the processor add the registers.'},
    ],
    general: 'The three numbers are there, but the sum is not right yet. Lesson {running-total} shows how a total goes on from the last answer.',
    solution: {change: [['# Write your program here\n', ANSWER]],
      why: 'The program fills three registers, adds two numbers and then the third, and asks the system to end it.'},
    pass: 'You wrote a whole program. The page also tried other numbers, and the sum was right each time.',
  },
};
