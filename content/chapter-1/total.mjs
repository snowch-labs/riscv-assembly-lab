// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const program = line => asm`
.text
.globl _start
_start:
    # Add three numbers
    li t0, 7
    li t1, 5
    li t3, 9
    add t2, t0, t1
    ${line}

${ENDING}`;

export default {
  id: '1.7',
  folder: 'lesson-7',
  title: 'Keep a running total',
  objective: 'Read a register and write to it in the same line.',
  intro: [
    'One `add` reads two registers, so it cannot add three numbers at once. This program needs two of them.',
    'After line 8 the register `t2` holds the sum of the first two numbers. The third number waits in register `t3` until line 9 needs it.',
  ],
  program: program('add t2, t2, t3'),
  action: 'step',
  registers: ['t0', 't1', 't2', 't3'],
  question: {
    line: 9,
    text: 'Before this line, `t2` holds 12 and `t3` holds 9. What happens?',
    choices: [
      {value: 'A', label: 'The register `t2` becomes 21', right: true,
        head: 'You chose A. That is right.',
        text: 'The processor reads the old 12 and the 9 first. Then it writes 21 over the 12.'},
      {value: 'B', label: 'The register `t2` becomes 9',
        mistake: 'The register is cleared before it is read',
        head: 'You chose B, but the total becomes 21.',
        text: 'The register is not cleared first. The processor reads the old 12 and the 9, and only then writes the sum.'},
      {value: 'C', label: 'The assembler stops, because `t2` is there twice',
        mistake: 'One register cannot be both input and answer',
        head: 'You chose C, but the line is fine, and the total becomes 21.',
        text: 'A line may read a register and write to the same one. The processor reads first and writes last.'},
    ],
    none: {head: 'The total becomes 21, as in A.', text: 'The processor reads the old 12 and the 9 first. Then it writes 21 over the 12.'},
  },
  run: 'Choose Step until line 9 has run. Watch how `t2` changes.',
  why: [
    'Line 8 made the total 12. Line 9 read that total, added the third number, and wrote 21 back to the same register.',
    'A fourth number needs only one more line like line 9. So one register is enough for the total, however many numbers there are.',
  ],
  tries: ['Add a fourth number. Put 4 in `t4` and then add it to the total. Each needs a new line of its own.'],
  takeaway: 'A line can read a register and write to the same one. The old number is read first.',
  fix: {
    goal: ['This program loses one of its numbers. It should:', {list: [
      'keep the three numbers where they are',
      'put the sum of all three in `t2`',
    ]}],
    program: program('add t2, t0, t3'),
    expect: {t0: 7, t1: 5, t3: 9, t2: 21},
    again: [
      {name: 't0', register: 't0', from: 7, to: 19, expect: {t0: 19, t1: 5, t3: 9, t2: 33}},
      {name: 't1', register: 't1', from: 5, to: 6, expect: {t0: 7, t1: 6, t3: 9, t2: 22}},
      {name: 't3', register: 't3', from: 9, to: 100, expect: {t0: 7, t1: 5, t3: 100, t2: 112}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t0', 't1', 't3'], text: 'One of the three numbers has changed. They should only be read. Use `t2` for the total.'},
      {phase: 'registers', regs: {t2: 16}, text: 'The total is 16, which is 7 + 9. After line 8 the total was 12. Which register does line 9 read in its place?'},
      {phase: 'registers', regs: {t2: 14}, text: 'The total is 14, which is 5 + 9. After line 8 the total was 12. Line 9 should go on from there.'},
      {phase: 'registers', regs: {t2: 24}, text: 'The total is 24, which is 12 + 12. It is kept now, but the third number is not in it.'},
      {phase: 'registers', regs: {t2: 12}, text: 'The total is 12, so the third number is not in it.'},
      {phase: 'start', text: 'Nearly. This works only if a register holds 0 before the program puts anything in it. On another computer it may not.'},
      {phase: 'again', fails: ['t0', 't1', 't3'], text: 'The number 21 is right for these three numbers only. The page tried others, and the total did not follow. Let the processor add the registers.'},
      {phase: 'again', fails: ['t3'], text: 'Nearly. The page put 100 in `t3` and the total did not follow. Read `t3` itself, whatever number it holds.'},
      {phase: 'again', text: 'Nearly. The page put other numbers in the registers, and the total did not follow. Read the registers themselves, whatever they hold.'},
    ],
    general: 'Step until line 8 has run. The total is 12 then. Line 9 should go on from that total.',
    pass: 'The total goes on from the last answer. The page also tried other numbers, and the total was right each time.',
  },
};
