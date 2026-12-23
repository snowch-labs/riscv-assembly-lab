// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'lower-part',
  title: 'Add the lower part',
  objective: 'Build a number from two instructions, as the assembler does.',
  intro: [
    'A `lui` alone loads only multiples of 4096. The program below should load 5000, and 5000 is 4096 and 904.',
    'Two ways are in the program. Lines 4 and 5 load the number in two parts, and line 6 is an `li` with the whole number.',
  ],
  program: asm`
.text
.globl _start
_start:
    lui t0, 1
    addi t0, t0, 904
    li t1, 5000

${ENDING}`,
  action: 'step',
  registers: ['t0', 't1'],
  hex: true,
  instructions: true,
  question: {
    line: 6,
    text: 'How many instructions does the processor get for the `li` on line 6?',
    choices: [
      {value: 'A', label: 'One, because it is one line',
        mistake: 'An li is an instruction that takes a number of any size',
        head: 'You chose A, but the processor gets two instructions.',
        text: 'The assembler makes two instructions out of this `li` because 5000 does not fit in 12 bits. Both are in the table.'},
      {value: 'B', label: 'Two, much like lines 4 and 5', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The assembler makes a `lui` for the upper part and a second instruction for the lower part.'},
      {value: 'C', label: 'None. The assembler puts 5000 in the register itself',
        mistake: 'The assembler can change registers before the program runs',
        head: 'You chose C, but the processor gets two instructions.',
        text: 'The assembler works before the program starts, so it cannot change a register. Only instructions do this while the program runs.'},
    ],
    none: {head: 'The processor gets two instructions, as in B.', text: 'The assembler makes a `lui` for the upper part and a second instruction for the lower part.'},
  },
  run: 'Choose Step four times. In the table, compare the two rows of line 6 with the rows of lines 4 and 5.',
  why: [
    'After the `lui` the register holds 4096, and the `addi` adds the 904 that is missing.',
    'For line 6 the assembler did the same work for you. The second instruction is an `addiw` there: an `addi` that keeps only 32 bits. For 5000 both give the same answer.',
  ],
  tries: ['Change 5000 on line 6 to 8192. How many instructions does the processor get for this line now? Decide first, then run the program.'],
  takeaway: 'A large number takes two instructions. The `lui` loads the upper part, and an `addi` adds the lower part.',
  fix: {
    goal: ['This program should add 10000 to the number in `t0` and leave the answer in `t2` at the end. The number 10000 is 2 times 4096, and 1808 more. The answer should be 10007 because `t0` holds 7. Instead `t2` holds 1815.'],
    program: asm`
.text
.globl _start
_start:
    li t0, 7

    # Put 10000 in t1
    lui t1, 2
    addi t1, x0, 1808
    add t2, t0, t1

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t2: 10007},
    again: [
      {name: 'other', register: 't0', from: 7, to: 2500, expect: {t2: 12500}},
      {name: 'negative', register: 't0', from: 7, to: -10000, expect: {t2: 0}},
    ],
    hints: [
      {phase: 'registers', source: String.raw`\blui\s+t1\b[^]*\b(addi\s+t1\s*,\s*x0|li\s+t1)\b`, regs: {t2: 1815}, text: 'Step through the program and look at `t1` after each line. The `lui` puts 8192 there. What does the next line do with the 8192?', more: 'The `addi` starts from `x0` and so from 0. It should start from the register that holds the 8192.'},
      {phase: 'registers', regs: {t2: 1815}, text: 'The program adds only 1808. The 8192 that the `lui` loads does not come into the sum.'},
      {phase: 'registers', regs: {t2: 8199}, text: 'The program adds only 8192, and 1808 is still missing. Does the `addi` put its answer in the register that the `add` reads?'},
      {phase: 'registers', regs: {t2: 3616}, text: 'The program adds 1808 two times, and not the 7. Which registers does the `add` read?'},
      {phase: 'registers', regs: {t2: 10000}, text: 'The 10000 is right, but the 7 is not added. The answer should be the sum of both numbers.'},
      {phase: 'again', text: 'The answer is right for 7 only. The page put other numbers in `t0` and the answer did not follow. Let the program add to the number in `t0` itself.'},
    ],
    general: 'The register `t1` should hold 8192 after the `lui` has run. After the next line `t1` should hold 10000, and then the `add` puts the sum of both numbers in `t2`.',
    solution: {change: [['addi t1, x0, 1808', 'addi t1, t1, 1808']],
      why: 'The `addi` has to add the lower part to what the `lui` has loaded.'},
    pass: 'You have loaded a large number in two parts. The page also tried other numbers, one of them negative.',
  },
};
