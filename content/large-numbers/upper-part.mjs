// SPDX-License-Identifier: MIT
import {FIVE_ABOVE} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'upper-part',
  title: 'Load the upper part of a number',
  objective: 'See where a `lui` puts its number.',
  intro: [
    'Every instruction has 32 bits, and an `addi` uses only 12 of them for its number. So this number can be 2047 at most. How can a program load a number such as 20000?',
    'The instruction `lui` uses 20 bits for its number. The name is short for load upper immediate. An immediate is a number that stands in the instruction. A register has 64 bits. So what does upper mean here?',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 5
    lui t1, 5

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  hex: true,
  instructions: true,
  question: {
    line: 5,
    text: 'What does `t1` hold when line 5 has run?',
    choices: [
      {value: 'A', label: '5, as in `t0`',
        mistake: 'A number in an instruction always goes to the rightmost bits',
        head: 'You chose A, but `t1` holds 20480.',
        text: 'The 5 does not go to the rightmost bits. A `lui` puts its number above the lowest 12 bits, and fills these 12 bits with zeros.'},
      {value: 'B', label: '20480, which is 5 times 4096', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'A `lui` puts its number above the lowest 12 bits, and 12 places to the left make a number 4096 times as large.'},
      {value: 'C', label: '21474836480, with the 5 in the upper half of the register',
        mistake: 'Upper means the upper half of the register',
        head: 'You chose C, but `t1` holds 20480.',
        text: 'Upper does not mean the upper half of the register. A `lui` puts its number just above the lowest 12 bits.'},
    ],
    none: {head: 'The register `t1` holds 20480, as in B.', text: 'A `lui` puts its number above the lowest 12 bits, and 12 places to the left make a number 4096 times as large.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step two times. Compare `t0` and `t1` in hexadecimal.',
  why: [
    FIVE_ABOVE,
    'In hexadecimal, `t1` holds a 5 and then three zeros. The three zeros are the lowest 12 bits. An `addi` can fill these 12 bits, because it has 12 bits for its number.',
    'So two instructions can share the work: a `lui` loads the upper part of a number, and an `addi` adds the lower part.',
  ],
  tries: ['Change the 5 on line 5 to 0x12345 and look at `t1` in hexadecimal. What does `t1` hold? Decide first, then run the program.'],
  takeaway: 'A `lui` loads its number times 4096.',
  fix: {
    goal: ['This program should add 24576 to the number in `t0` and leave the answer in `t2` at the end. The answer should be 24676 because `t0` holds 100. Instead `t2` holds 100663396.'],
    program: asm`
.text
.globl _start
_start:
    li t0, 100

    # Add 24576
    lui t1, 24576
    add t2, t0, t1

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t2: 24676},
    again: [
      {name: 'other', register: 't0', from: 100, to: 9000, expect: {t2: 33576}},
      {name: 'negative', register: 't0', from: 100, to: -24576, expect: {t2: 0}},
    ],
    hints: [
      {phase: 'registers', source: String.raw`\blui\b`, regs: {t2: 100663396}, text: 'The number in `t1` is much too large. A `lui` loads its number times 4096. Which number times 4096 is 24576?'},
      {phase: 'registers', regs: {t2: 106}, text: 'The 6 is in the rightmost bits of `t1` now, so the program adds 6. Which instruction puts the 6 above the lowest 12 bits?'},
      {phase: 'registers', source: String.raw`\blui\b`, regs: {t2: 20580}, text: 'The program adds 20480 now, and that is 5 times 4096. The number to add is 24576.'},
      {phase: 'registers', regs: {t2: 24576}, text: 'The 24576 is right, but the 100 is not added. The answer should be the sum of both numbers.'},
      {phase: 'registers', regs: {t2: 100}, text: 'Nothing was added to the 100. Does `t1` hold 24576 before the `add` runs?'},
      {phase: 'again', text: 'The answer is right for 100 only. The page put other numbers in `t0` and the answer did not follow. Let the program add to the number in `t0` itself.'},
    ],
    general: 'The register `t1` should hold 24576 before the `add` runs. A `lui` loads its number times 4096, so divide 24576 by 4096 first.',
    solution: {change: [['lui t1, 24576', 'lui t1, 6']],
      why: 'A `lui` loads its number times 4096, and 6 times 4096 is 24576.'},
    pass: 'The program adds 24576. The page also tried other numbers, one of them negative.',
  },
};
