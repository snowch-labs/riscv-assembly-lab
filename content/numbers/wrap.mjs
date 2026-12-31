// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'wrap',
  title: 'Add past the largest number',
  objective: 'See what is left when a sum needs more than 64 bits.',
  hex: true,
  intro: [
    'When a program counts things, it often reads the bits of a register as a number that is never negative. Such a number is called unsigned.',
    'The largest unsigned number has 64 ones. Here `t0` holds that number, and the program adds 1.',
  ],
  program: asm`
.text
.globl _start
_start:
    # The largest unsigned number
    li t0, 0xffffffffffffffff

    # Add 1
    addi t0, t0, 1

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0'],
  question: {
    line: 8,
    text: 'What happens to `t0` when line 8 runs?',
    choices: [
      {value: 'zero', label: 'The register holds 0 then', right: true,
        head: 'You chose zero. Your guess is right.',
        text: 'The whole answer needs 65 bits: a 1 and then 64 zeros. The processor keeps the lowest 64 bits, and they are all 0.'},
      {value: 'the largest', label: 'The register stays at the largest number',
        mistake: 'A register stops at its limit',
        head: 'You chose the largest, but the answer is 0.',
        text: 'An `addi` does not stop at the limit. The whole answer needs 65 bits, and the processor keeps only the lowest 64, which are all 0.'},
      {value: 'an error', label: 'The program stops with an error',
        mistake: 'The processor reports a sum that is too big',
        head: 'You chose an error, but the program goes on with 0.',
        text: 'RISC-V gives no error here. The bit that does not fit is dropped, and the 64 bits that are left are all 0.'},
    ],
    none: {head: 'The answer is 0.', text: 'The whole answer needs 65 bits: a 1 and then 64 zeros. The processor keeps the lowest 64 bits, and they are all 0.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step two times. The page writes the largest number as -1 because the bits are the same. What does line 8 change?',
  why: [
    'The count wrapped round. A count that wraps round goes past its end and begins again at 0, as a clock does at midnight.',
    'The same 64 ones mean -1 when you read them as a signed number. With that meaning the sum is -1 + 1 and 0 is simply right. The processor adds in the same way for both meanings.',
    'Wrapping round is useful. A counter that never stops will wrap one day. When you subtract an earlier reading from a later one, the answer is still the time between the two readings. The answer is right as long as the counter has not gone all the way round. The name `sub` is short for subtract. A `sub` takes the last register from the one before it, so `sub` with 9 and then 4 gives 5.',
  ],
  tries: ['Change the 1 at the end of line 8 to 3 and step through the program again. What is left now?'],
  takeaway: 'An `add` keeps the lowest 64 bits of a sum, and the processor says nothing about the rest.',
  fix: {
    goal: ['A counter showed the number in `t0` first, and later it showed 3. Between the two readings the counter wrapped round. The later reading is in `t1` here. This program should put in `t2` how far the counter went. The answer should be 5, but the program gives -5.'],
    program: asm`
.text
.globl _start
_start:
    # The two readings
    li t0, 0xfffffffffffffffe
    li t1, 3

    # How far did the counter go?
    sub t2, t0, t1

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t2: 5},
    again: [
      {name: 'first', register: 't0', from: -2, to: -7, expect: {t2: 10}},
      {name: 'later', register: 't1', from: 3, to: 20, expect: {t2: 22}},
    ],
    hints: [
      {phase: 'registers', regs: {t2: -5}, text: 'The size is right, but the answer is negative. Look at the order of the last two registers of the `sub` line. Which reading should be taken away?'},
      {phase: 'registers', regs: {t2: 1}, text: 'Your answer is the sum of the two readings. How far the counter went is the difference between the two readings.'},
      {phase: 'registers', regs: {t2: 0}, text: 'Nothing is in `t2` yet. Put the answer in that register.'},
      {phase: 'again', text: 'The answer 5 is right for these readings only. The page tried other readings, and your answer did not follow. Let the processor work the answer out from both registers.'},
    ],
    general: 'How far the counter went is the later reading minus the first one. Which register does the `sub` take away now?',
    solution: {change: [['t2, t0, t1', 't2, t1, t0']],
      why: 'The first reading is taken away from the later one, so the first reading has to stand last.'},
    pass: 'The later reading minus the first is right, also when the counter wrapped round in between.',
  },
};
