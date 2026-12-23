// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'wrap',
  title: 'Add past the largest number',
  objective: 'See what is left when a sum needs more than 64 bits.',
  hex: true,
  intro: [
    'When a program counts things, it often reads the bits of a register as a number that is never negative. That is called unsigned.',
    'The largest unsigned number has 64 ones. Here `t0` holds it, and the program adds 1.',
  ],
  program: asm`
.text
.globl _start
_start:
    # The largest unsigned number
    li t0, 0xffffffffffffffff

    # Add 1 to it
    addi t0, t0, 1

${ENDING}`,
  action: 'step',
  registers: ['t0'],
  question: {
    line: 8,
    text: 'What happens to `t0` when this line runs?',
    choices: [
      {value: 'zero', label: 'It holds 0 after that', right: true,
        head: 'You chose zero. That is right.',
        text: 'The whole answer needs 65 bits: a 1 and then 64 zeros. The processor keeps the lowest 64 bits, and they are all 0.'},
      {value: 'the largest', label: 'It stays at the largest number',
        mistake: 'A register stops at its limit',
        head: 'You chose the largest, but the answer is 0.',
        text: 'An `addi` does not stop at the limit. The whole answer needs 65 bits, and the processor keeps the lowest 64. They are all 0.'},
      {value: 'an error', label: 'The program stops with an error',
        mistake: 'The processor reports a sum that is too big',
        head: 'You chose an error, but the program goes on with 0.',
        text: 'RISC-V gives no error here. The bit that does not fit is dropped, and the 64 bits that are left are all 0.'},
    ],
    none: {head: 'The answer is 0.', text: 'The whole answer needs 65 bits: a 1 and then 64 zeros. The processor keeps the lowest 64 bits, and they are all 0.'},
  },
  run: 'Choose Step until line 8 has run. The page writes the largest number as -1 because the bits are the same.',
  why: [
    'The count went past its end and began again at 0, as a clock does at midnight. This is called wrapping round.',
    'You saw these bits in lesson {negative} where they mean -1. Read that way, the sum is -1 + 1 and 0 is simply right. The processor does the same thing for both.',
    'Wrapping round is useful. A counter that never stops will wrap one day. When you subtract an earlier reading from a later one, the answer is still the time between them. That holds as long as the counter has not gone all the way round. The instruction `sub` takes the last register from the one before it, so `sub` with 9 and then 4 gives 5.',
  ],
  tries: ['Change the 1 at the end of line 8 to 3 and step through it again. What is left now?'],
  takeaway: 'An `add` keeps the lowest 64 bits of a sum, and the processor says nothing about the rest.',
  fix: {
    goal: ['A counter showed the number in `t0` first, and later it showed 3. In between it wrapped round. The later number is in `t1` here. This program should put in `t2` how far it counted. The answer should be 5. It is -5.'],
    program: asm`
.text
.globl _start
_start:
    # The two readings
    li t0, 0xfffffffffffffffe
    li t1, 3

    # How far did it count?
    sub t2, t0, t1

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t2: 5},
    again: [
      {name: 'first', register: 't0', from: -2, to: -7, expect: {t2: 10}},
      {name: 'later', register: 't1', from: 3, to: 20, expect: {t2: 22}},
    ],
    hints: [
      {phase: 'registers', regs: {t2: -5}, text: 'The number is right but it is negative. Look at the order of the last two registers on line 9. Which reading should be taken away?'},
      {phase: 'registers', regs: {t2: 1}, text: 'That is the sum of the readings. How far it counted is the difference between them.'},
      {phase: 'registers', regs: {t2: 0}, text: 'Nothing is in `t2` yet. The answer should go there.'},
      {phase: 'again', text: 'The answer 5 is right for these readings only. The page tried others, and your answer did not follow. Let the processor work it out from both registers.'},
    ],
    general: 'How far it counted is the later reading minus the first one. On line 9, which register does `sub` take away?',
    pass: 'The later reading minus the first is right, also when the counter wrapped round in between.',
  },
};
