// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const program = (comment, fourth, lines) => asm`
.text
.globl _start
_start:
    # ${comment}
    li t0, 7
    li t1, 5
    li t3, 9
${fourth}    add t2, t0, t1
${lines}
${ENDING}`;

export default {
  id: 'running-total',
  title: 'Keep a running total',
  objective: 'Read a register and write to it in the same line.',
  intro: [
    'One `add` reads two registers, so it cannot add three numbers at once. This program needs two `add` lines.',
    'After line 8 the register `t2` holds the sum of the first two numbers. The third number waits in register `t3` until line 9 needs it.',
  ],
  focus: [5, 6, 7, 8, 9],
  program: program('Add three numbers', '', '    add t2, t2, t3\n'),
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2', 't3'],
  question: {
    line: 9,
    text: 'Before line 9 runs, `t2` holds 12 and `t3` holds 9. What happens on line 9?',
    choices: [
      {value: 'A', label: 'The register `t2` becomes 21', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The processor reads the old 12 and the 9 first. Then it writes 21 over the 12.'},
      {value: 'B', label: 'The register `t2` becomes 9',
        mistake: 'The register is cleared before it is read',
        head: 'You chose B, but the total becomes 21.',
        text: 'The register is not cleared first. The processor reads the old 12 and the 9, and only then writes the sum.'},
      {value: 'C', label: 'An error, because `t2` is there twice',
        mistake: 'One register cannot be both input and answer',
        head: 'You chose C, but the line is fine, and the total becomes 21.',
        text: 'A line may read a register and write to the same one. The processor reads first and writes last.'},
    ],
    none: {head: 'The total becomes 21, as in A.', text: 'The processor reads the old 12 and the 9 first. Then it writes 21 over the 12.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step. Each time, one line runs. Which two lines change `t2` here?',
  why: [
    'Line 8 made the total 12. Line 9 read that total, added the third number, and wrote 21 back to the same register.',
    'A fourth number needs only one more line like line 9. So one register is enough for the total, however many numbers there are.',
  ],
  tries: ['Put the line below in place of line 9. What will `t2` hold? Decide first, then run the program.', {code: '    add t2, t2, t2'}],
  takeaway: 'A line can read a register and write to the same one. The old number is read first.',
  fix: {
    goal: ['This program adds four numbers, and loses part of the total. It should:', {list: [
      'keep the four numbers where they are',
      'put the sum of all four in `t2`',
    ]}],
    program: program('Add four numbers', '    li t4, 4\n', '    add t2, t2, t3\n    add t2, t0, t4\n'),
    expect: {t0: 7, t1: 5, t3: 9, t4: 4, t2: 25},
    again: [
      {name: 't0', register: 't0', from: 7, to: 19, expect: {t0: 19, t1: 5, t3: 9, t4: 4, t2: 37}},
      {name: 't1', register: 't1', from: 5, to: 6, expect: {t0: 7, t1: 6, t3: 9, t4: 4, t2: 26}},
      {name: 't3', register: 't3', from: 9, to: 100, expect: {t0: 7, t1: 5, t3: 100, t4: 4, t2: 116}},
      {name: 't4', register: 't4', from: 4, to: 50, expect: {t0: 7, t1: 5, t3: 9, t4: 50, t2: 71}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t0', 't1', 't3', 't4'], text: 'One of the four numbers has changed. Your program should only read those numbers. Use `t2` for the total.'},
      {phase: 'registers', regs: {t2: 11}, text: 'The total is 11, which is 7 + 4. Before the last `add` the total should be 21. Which register does the last `add` read instead of the total?'},
      {phase: 'registers', regs: {t2: 9}, text: 'The total is 9, which is 5 + 4. Before the last `add` the total should be 21. The last `add` should go on from 21.'},
      {phase: 'registers', regs: {t2: 13}, text: 'The total is 13, which is 9 + 4. Before the last `add` the total should be 21. The last `add` should go on from 21.'},
      {phase: 'registers', regs: {t2: 42}, text: 'The total is 42, which is 21 + 21. The last `add` adds the total to itself now. The last `add` should add the fourth number.'},
      {phase: 'registers', regs: {t2: 21}, text: 'The total is 21, so the fourth number is missing. One more `add` has to add that number to the total.'},
      {phase: 'start', text: 'Nearly. Your program works only if a register holds 0 before you put anything in it. On another computer that register may hold another number.'},
      {phase: 'again', fails: ['t0', 't1', 't3', 't4'], text: 'The number 25 is right for these four numbers only. The page tried other numbers, and the total did not follow. Let the processor add the registers.'},
      {phase: 'again', fails: ['t4'], text: 'Nearly. The page put 50 in `t4` and the total did not follow. Read `t4` itself, whatever number it holds.'},
      {phase: 'again', text: 'Nearly. The page put other numbers in the registers, and the total did not follow. Read the registers themselves, whatever they hold.'},
    ],
    general: 'Step until three numbers are added. The total is 21 then. The last `add` should go on from that total.',
    solution: {change: [['t2, t0, t4', 't2, t2, t4']],
      why: 'Line 11 now reads the total so far from `t2` and adds the fourth number to that total.'},
    pass: 'The total goes on from the last answer. The page also tried other numbers, and the total was right each time.',
  },
};
