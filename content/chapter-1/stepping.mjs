// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const program = second => asm`
.text
.globl _start
_start:
    # Put numbers in registers
    addi t0, x0, 3
    ${second}
    addi t2, t1, 1

${ENDING}`;

export default {
  id: '1.2',
  folder: 'lesson-2',
  title: 'Step through a program',
  objective: 'Run one instruction at a time and watch the registers.',
  intro: [
    'The processor is the part of a computer that runs programs. It does one small job at a time, called an instruction. A register is a place inside the processor that holds one number.',
    'Line 5 is an instruction. The name `addi` is short for add immediate, which means: add a number that is written in the line. This one reads the register `x0` and adds 3. Then it writes the answer to `t0` because that register is named first.',
    'The register `x0` is special. It always holds 0.',
  ],
  program: program('addi t1, x0, 4'),
  note: 'Lines 1 to 3 say where the program starts. Lines 10 to 12 end it. Lessons 1.4 and 1.6 explain them.',
  action: 'step',
  registers: ['x0', 't0', 't1', 't2'],
  question: {
    line: 6,
    until: 'end',
    text: 'What does `t1` hold after this line?',
    choices: [
      {value: '4', label: '4', right: true,
        head: 'You chose 4. That is right.',
        text: 'Line 6 reads `x0` and adds 4. That is 0 + 4.'},
      {value: '7', label: '7',
        mistake: 'Each line adds to the last answer, as on a calculator',
        head: 'You chose 7, but the answer is 4.',
        text: 'An instruction uses only the registers named in its own line. Line 6 names `x0` and not `t0` so the 3 from line 5 is not used. It works out 0 + 4.'},
    ],
    none: {head: 'The answer is 4.', text: 'Line 6 reads `x0` and adds 4. That is 0 + 4.'},
  },
  run: 'Choose Step. Each time, one instruction runs. Watch which register changes, and go on until the program ends.',
  why: [
    {list: [
      'Line 5 puts 3 in `t0` and changes nothing else.',
      'Line 6 puts 4 in `t1` and does not look at `t0` at all.',
      'Line 7 does use an earlier answer. It reads `t1` and adds 1, so `t2` gets 5.',
    ]},
  ],
  tries: ['Change the 4 on line 6 to 9. Which registers will be different at the end? Decide first, then run it.'],
  takeaway: 'An instruction reads only the registers named in its line. It writes to the first one.',
  fix: {
    goal: ['One line of this program reads the wrong register. The program should:', {list: [
      'put 3 in `t0`',
      'put 4 in `t1` whatever `t0` holds',
      'add 1 to `t1` and put the answer in `t2`',
    ]}],
    program: program('addi t1, t0, 4'),
    expect: {t0: 3, t1: 4, t2: 5},
    again: [
      {name: 't0', register: 't0', from: 3, to: 5, expect: {t1: 4, t2: 5}},
      {name: 't1', register: 't1', from: 4, to: 9, expect: {t1: 9, t2: 10}},
    ],
    hints: [
      {phase: 'registers', regs: {t0: 3, t1: 7}, text: 'Line 6 worked out 3 + 4. Which register does it read? Which one always holds 0?'},
      {phase: 'registers', regs: {t1: 4}, wrong: ['t0'], text: 'Now `t1` is right, but line 5 has to go on putting 3 in `t0` as before. Put line 5 back, and look at line 6.'},
      {phase: 'registers', regs: {t0: 3, t1: 4}, text: 'The first two are right. Line 7 should add 1 to `t1` and it was right to begin with.'},
      {phase: 'again', fails: ['t0'], text: 'Nearly. The numbers are right, but only while `t0` holds 3. The page put 5 there, and `t1` or `t2` came out wrong. Which register always holds 0?'},
      {phase: 'again', fails: ['t0', 't1'], text: 'Nearly. The numbers are right, but not for the right reason. The page put another number in `t0` and a wrong answer came out. Which register always holds 0?'},
      {phase: 'again', fails: ['t1'], text: 'Nearly. The numbers are right, but line 7 does not use `t1` for the answer. The page put 9 in `t1` and then 10 was the right answer. Line 7 has to read `t1` itself.'},
    ],
    general: 'Step through and watch the registers. After line 6 there should be 4 in `t1` and still 3 in `t0` as before.',
    pass: 'Each line reads only the registers it names. The page also put other numbers in `t0` and `t1` and your program was right each time.',
  },
};
