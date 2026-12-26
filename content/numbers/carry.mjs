// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'carry',
  title: 'Notice that a sum did not fit',
  objective: 'Let the program find out that a count wrapped.',
  hex: true,
  intro: [
    'When a sum goes past the largest number, the count starts again at 0 and the processor says nothing. A program that has to know when a sum wrapped must find out for itself.',
    'The instruction `sltu` compares two unsigned numbers. If its second register holds less than its third, its first register gets 1. If not, its first register gets 0.',
  ],
  program: asm`
.text
.globl _start
_start:
    # The largest number, plus 3
    li t0, 0xffffffffffffffff
    addi t1, t0, 3

    # Is the answer less than t0?
    sltu t2, t1, t0

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  question: {
    line: 9,
    text: 'The answer in `t1` is 2. Which number does line 9 put in `t2` then?',
    choices: [
      {value: '0', label: '0',
        mistake: 'All ones always means -1, and 2 is not less than -1',
        head: 'You chose 0, but the number is 1.',
        text: 'The bits in `t0` can mean -1. But `sltu` reads the same bits as the largest unsigned number, and 2 is less than that number.'},
      {value: '1', label: '1', right: true,
        head: 'You chose 1. Your guess is right.',
        text: 'For `sltu` the bits in `t0` are the largest unsigned number, and 2 is less than that number.'},
      {value: '2', label: '2',
        mistake: 'A comparison gives the smaller number',
        head: 'You chose 2, but the number is 1.',
        text: 'The smaller number is 2, but `sltu` does not give a number back. It answers a question: 1 for yes, and 0 for no.'},
    ],
    none: {head: 'The number is 1.', text: 'For `sltu` the bits in `t0` are the largest unsigned number, and 2 is less than that number.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step. Each time, one line runs. What does `t1` hold before line 9 compares?',
  why: [
    'You added to a number, and the answer is smaller than the number you began with. An unsigned sum gets smaller only when it wrapped.',
    'So a program can find out if an unsigned sum wrapped. The program asks if the answer is less than one of the two numbers. A 1 means that the sum did not fit. The bit that is lost has a name: the carry.',
    'The name `sltu` is short for set if less than, unsigned.',
  ],
  tries: ['Change the number on line 5 to 6 and step through the program again. What does line 9 say about a sum that fits?'],
  takeaway: 'An unsigned sum that is less than one of its two numbers did not fit.',
  fix: {
    goal: ['This program adds two unsigned numbers. It should put 1 in `t3` when the sum does not fit, and 0 when it does. The sum on line 7 does not fit, but the program says 0.'],
    program: asm`
.text
.globl _start
_start:
    # Add two numbers
    li t0, 0xfffffffffffffff0
    li t1, 20
    add t2, t0, t1

    # Did the sum wrap?
    sltu t3, t0, t2

${ENDING}`,
    registers: ['t0', 't1', 't2', 't3'],
    expect: {t2: 4, t3: 1},
    again: [
      {name: 'fits', register: 't0', from: -16, to: 6, expect: {t2: 26, t3: 0}},
      {name: 'just fits', register: 't1', from: 20, to: 15, expect: {t2: -1, t3: 0}},
      {name: 'both large', register: 't1', from: 20, to: -5, expect: {t2: -21, t3: 1}},
      {name: 'just wraps', register: 't1', from: 20, to: 16, expect: {t2: 0, t3: 1}},
    ],
    hints: [
      {phase: 'registers', regs: {t3: 0}, source: String.raw`\bsgtu\b.*\bt2\s*,\s*t[01]\b`, text: 'A wrapped sum is less than the two numbers. But `sgtu` asks if the sum is greater.'},
      {phase: 'registers', wrong: ['t2'], text: 'The sum in `t2` has changed. Leave `t2` as the `add` worked it out.'},
      {phase: 'registers', regs: {t3: 0}, source: String.raw`\bslt\b`, text: 'Without the last letter of its name, `slt` reads the numbers as signed. Then `t0` holds -16.'},
      {phase: 'registers', regs: {t3: 0}, text: 'The program says that the sum fits. A wrapped sum is the smaller number, so the sum has to stand second in the comparison. Which register holds the sum?'},
      {phase: 'again', text: 'The program is right to say 1 here, but it is wrong for other numbers. A 1 should come only when the sum wrapped. Compare the sum itself with one of the two numbers.'},
    ],
    general: 'A sum that wrapped is less than each of the two numbers. Which register holds the sum, and where does that register belong in the comparison?',
    solution: {change: [['t3, t0, t2', 't3, t2, t0']],
      why: 'A sum that wrapped is less than each of the two numbers, so line 10 has to ask if `t2` is less than `t0` here.'},
    pass: 'The program now notices when a sum does not fit, and says 0 when it does.',
  },
};
