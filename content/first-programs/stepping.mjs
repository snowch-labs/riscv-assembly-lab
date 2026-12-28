// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const program = (first, second, last) => asm`
.text
.globl _start
_start:
    # Put numbers in registers
    addi t0, x0, ${first}
    addi t1, ${second}
    addi t2, t1, ${last}

${ENDING}`;

export default {
  id: 'stepping',
  title: 'Which registers a line uses',
  objective: 'See which register an `addi` reads and which one it changes.',
  intro: [
    'The processor runs a program one small job at a time. Each job is called an instruction. A register is a place inside the processor that holds one number.',
    'Line 5 adds 3 to the number in the register `x0` and writes the answer to `t0` because that register is named first. The number in `x0` is always 0.',
  ],
  focus: [5, 6, 7],
  program: program(3, 'x0, 4', 1),
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  registers: ['x0', 't0', 't1', 't2'],
  question: {
    until: 'end',
    text: 'When the program ends, what do the registers `t0` to `t2` hold, in order?',
    choices: [
      {value: 'A', label: '3, 4 and 5', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'Each `addi` adds its number to the one register that it reads. Line 6 reads `x0` so `t1` gets 0 + 4. Line 7 reads `t1` so `t2` gets 4 + 1.'},
      {value: 'B', label: '3, 7 and 8',
        mistake: 'Each line adds to the last answer, as on a calculator',
        head: 'You chose B, but the registers hold 3, 4 and 5.',
        text: 'An `addi` uses only the register named in its own line. Line 6 names `x0` and not `t0` so the 3 from line 5 is not used. Line 6 works out 0 + 4.'},
      {value: 'C', label: '3, 4 and 1',
        mistake: 'An addi puts its number in a register and reads nothing',
        head: 'You chose C, but `t2` holds 5.',
        text: 'Line 7 reads `t1` and adds 1 to the 4 in it. So `t2` gets 4 + 1. An `addi` always adds its number to the register that it reads.'},
    ],
    none: {head: 'The registers hold 3, 4 and 5, as in A.', text: 'Each `addi` adds its number to the one register that it reads. Line 6 reads `x0` so `t1` gets 0 + 4. Line 7 reads `t1` so `t2` gets 4 + 1.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step. Each time, one instruction runs and the page marks the next line. Which register does each line change?',
  why: [
    {list: [
      'Line 5 puts 3 in `t0` and changes nothing else.',
      'Line 6 puts 4 in `t1` and does not look at `t0` at all.',
      'Line 7 does use an earlier answer. It reads `t1` and adds 1, so `t2` gets 5.',
    ]},
    'The name `addi` is short for add immediate. An immediate is a number that stands in the line itself, such as the 3 on line 5.',
    'Lines 1 to 3 say where the program starts, as lesson {start} explains. Lines 10 to 12 end the program, as lesson {end} explains.',
    {head: 'About registers'},
    {list: [
      'The processor has 32 registers for whole numbers. They are `x0` to `x31` in order. Each register also has a second name that says what programs use the register for. For example, `x5` and `t0` are the same register. The `t` is short for temporary.',
      'Each register holds 64 bits. Lesson {hexadecimal} says what a bit is, and chapter 2 shows what fits in 64 bits.',
      'Memory holds far more numbers, but it is outside the part of the processor that calculates, and reading from it can take much longer. So a program brings numbers into registers, calculates there, and stores the results in memory. Chapter 4 shows how.',
    ]},
  ],
  tries: ['Change the 4 on line 6 to 9. Which registers will be different at the end? Decide first, then run the program.'],
  takeaway: 'An `addi` reads only the second register in its line. It writes the answer to the first one.',
  fix: {
    goal: ['One line of this program reads the wrong register. The program should:', {list: [
      'put 10 in `t0`',
      'put 20 in `t1` no matter what `t0` holds',
      'add 5 to `t1` and put the answer in `t2`',
    ]}],
    program: program(10, 't0, 20', 5),
    expect: {t0: 10, t1: 20, t2: 25},
    again: [
      {name: 't0', register: 't0', from: 10, to: 12, expect: {t1: 20, t2: 25}},
      {name: 't1', register: 't1', from: 20, to: 40, expect: {t1: 40, t2: 45}},
    ],
    hints: [
      {phase: 'registers', regs: {t0: 10, t1: 30}, text: 'The `addi` for `t1` worked out 10 + 20. Which register does that `addi` read? Which register always holds 0?'},
      {phase: 'registers', regs: {t1: 20}, wrong: ['t0'], text: 'Now `t1` is right, but `t0` should hold 10 as before. Put the line for `t0` back as it was, and look at the line for `t1` again.'},
      {phase: 'registers', regs: {t0: 10, t1: 20}, text: 'The numbers in `t0` and `t1` are right. Put the `addi` for `t2` back as it was. Then 5 is added to `t1` again.'},
      {phase: 'again', fails: ['t0'], text: 'Nearly. The numbers are right, but only while `t0` holds 10. The page put 12 in that register, and `t1` or `t2` came out wrong. The `addi` for `t1` should read a register that always holds 0. Which register is that?'},
      {phase: 'again', fails: ['t0', 't1'], text: 'Nearly. The numbers are right, but not for the right reason. The page put another number in `t0` and a wrong answer came out. Which register always holds 0?'},
      {phase: 'again', fails: ['t1'], text: 'Nearly. The numbers are right, but the line for `t2` does not use `t1` for the answer. The page put 40 in `t1` and then 45 was the right answer. That line has to read `t1` itself.'},
    ],
    general: 'Step through and watch the registers. When the `addi` for `t1` has run, that register should hold 20. The 10 from the line above should still be in `t0` as before.',
    solution: {change: [['t1, t0, 20', 't1, x0, 20']],
      why: 'The register `x0` always holds 0, so line 6 puts 20 in `t1` every time.'},
    pass: 'Each line reads only the registers it names. The page also put other numbers in `t0` and `t1` and your program was right each time.',
  },
};
