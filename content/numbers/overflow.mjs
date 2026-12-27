// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'overflow',
  title: 'Notice that a signed sum did not fit',
  objective: 'Go past the largest signed number.',
  hex: true,
  intro: [
    'A register has 64 bits. For signed numbers, half of the patterns are used for negative numbers. So the largest signed number is only about half as large as the largest unsigned number.',
    'The largest signed number has a 0 on the left and then 63 ones. Here the program adds 1 to that number.',
  ],
  program: asm`
.text
.globl _start
_start:
    # The largest signed number
    li t0, 0x7fffffffffffffff
    li t1, 1

    # Add, and look at the answer
    add t2, t0, t1
    slt t3, t2, t0

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  whole: true,
  registers: ['t0', 't1', 't2', 't3'],
  question: {
    line: 9,
    text: 'What does line 9 put in `t2` if you read the sum as a signed number?',
    choices: [
      {value: '0', label: '0',
        mistake: 'Every sum that does not fit wraps to 0',
        head: 'You chose 0, but the sum is the lowest number.',
        text: 'The sum fits in 64 bits, so no bit is lost. The sum is a 1 and then 63 zeros. Read as signed, the sum is the lowest number there is.'},
      {value: 'the next larger number', label: 'The next larger number',
        mistake: 'A sum of two positive numbers is always positive',
        head: 'You chose the next larger number, but the sum is the lowest number.',
        text: 'There is no larger signed number. The sum is a 1 and then 63 zeros. Read as signed, the sum is the lowest number there is.'},
      {value: 'the lowest number', label: 'The lowest number there is', right: true,
        head: 'You chose the lowest number. Your guess is right.',
        text: 'The sum is a 1 and then 63 zeros. The leftmost bit is 1, so the sum is negative, and no signed number is lower.'},
    ],
    none: {head: 'The sum is the lowest number there is.', text: 'The sum is a 1 and then 63 zeros. The leftmost bit is 1, so the sum is negative.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step. Each time, one line runs. Line 9 adds, and line 10 compares the answer with `t0` as signed numbers.',
  why: [
    'Two positive numbers gave a negative sum. A signed sum that does not fit is called signed overflow. Signed overflow is not the same as a carry. A carry is a bit that finds no room in the register, and no bit was lost here.',
    'Adding a number that is not negative should never make the answer smaller. Line 10 put 1 in `t3` so the sum did not fit.',
    'If the second number is negative, the answer should be smaller. So a program asks two questions. Is the second number negative? Is the answer smaller than the first number? The sum fits when both questions have the same answer.',
    'The instruction `xor` compares two registers bit by bit. It gives 1 where the two bits are different, and 0 where they are the same.',
  ],
  tries: ['Change the number on line 5 to 100 and step through the program again. What does line 10 say about a sum that fits?'],
  takeaway: 'A signed sum can fail to fit when no bit is lost. So a signed sum needs a check of its own.',
  fix: {
    goal: ['This program should put 1 in `t5` when the signed sum in `t2` does not fit, and 0 when it does. The sum of 5 and -3 fits, but the program says 1. The two questions on lines 10 and 11 are right. The instruction `or` gives 1 when at least one of the two bits is 1.'],
    program: asm`
.text
.globl _start
_start:
    # Add two signed numbers
    li t0, 5
    li t1, -3
    add t2, t0, t1

    # Negative? Smaller?
    slt t3, t1, x0
    slt t4, t2, t0

    # Did the sum fit?
    or t5, t3, t4

${ENDING}`,
    registers: ['t2', 't3', 't4', 't5'],
    expect: {t2: 2, t5: 0},
    again: [
      {name: 'below', register: 't0', from: 5, to: '-9223372036854775808', expect: {t2: '9223372036854775805', t5: 1}},
      {name: 'above', register: 't1', from: -3, to: '9223372036854775807', expect: {t2: '-9223372036854775804', t5: 1}},
      {name: 'fits', register: 't1', from: -3, to: 4, expect: {t2: 9, t5: 0}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t2'], text: 'The sum in `t2` has changed. Leave `t2` as the `add` worked it out.'},
      {phase: 'registers', regs: {t3: 1, t4: 1, t5: 1}, text: 'Both questions have the answer 1, so the two answers agree and the sum fits. The answer in `t5` should be 1 only when the two answers are different.'},
      {phase: 'again', text: 'The program is right for the sum of 5 and -3. The page also tried sums that do not fit, and other sums that do. Work out `t5` from the two answers of the comparisons.'},
    ],
    general: 'The sum fits when `t3` and `t4` agree. Which instruction gives 0 for two equal bits, and 1 for two different bits?',
    solution: {change: [['or t5', 'xor t5']],
      why: 'The answer of `xor` is 1 only when the two bits are different, and different answers mean that the sum did not fit.'},
    pass: 'The program now notices when a signed sum goes past either end.',
  },
};
