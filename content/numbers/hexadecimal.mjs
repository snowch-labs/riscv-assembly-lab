// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'hexadecimal',
  title: 'Read a hexadecimal number',
  objective: 'Work out what a number like 0x2a is worth.',
  hex: true,
  intro: [
    'You write numbers with ten digits, 0 to 9. In 42 the 4 counts tens and the 2 counts ones.',
    'Programs often use sixteen digits: 0 to 9, and then `a` to `f` for 10 to 15. The place on the left then counts sixteens. This is called hexadecimal. The mark `0x` in front says that a number is written this way.',
  ],
  program: asm`
.text
.globl _start
_start:
    # A hexadecimal number
    li t0, 0x2a

${ENDING}`,
  action: 'step',
  registers: ['t0'],
  question: {
    line: 5,
    text: 'Which number does this line put in `t0`?',
    choices: [
      {value: '30', label: '30',
        mistake: 'Each place is worth 10, as in decimal',
        head: 'You chose 30, but it is 42.',
        text: 'The 2 counts sixteens and not tens, so it is worth 32. The `a` is worth 10. Together that is 42.'},
      {value: '42', label: '42', right: true,
        head: 'You chose 42. That is right.',
        text: 'The 2 counts sixteens, so it is worth 32. The `a` is worth 10. Together that is 42.'},
      {value: '210', label: '210',
        mistake: 'The digits are written side by side: 2, then 10',
        head: 'You chose 210, but it is 42.',
        text: 'The digits are added, not put side by side. The 2 counts sixteens, so it is worth 32. The `a` adds 10.'},
    ],
    none: {head: 'It is 42.', text: 'The 2 counts sixteens, so it is worth 32. The `a` is worth 10. Together that is 42.'},
  },
  run: 'Choose Step once, so that line 5 runs. The page then shows the number in both ways.',
  why: [
    'Now `t0` holds one number. The page shows it as 42 and as 0x2a. The register does not know which way you wrote it.',
    'A register holds 64 bits. A bit is a 0 or a 1. One hexadecimal digit stands for exactly four bits: 2 is 0010 and `a` is 1010. So hexadecimal is a short way to write bits, and that is why programs use it.',
  ],
  tries: ['Change 0x2a to 42 and step through it again. Then try 0b101010, which is the same number written in bits.'],
  takeaway: 'In a hexadecimal number each place is worth 16 times the place to its right.',
  fix: {
    goal: ['This program should add hexadecimal 20 to the number in `t0` and put the answer in `t2` but it adds something else. The answer should be 0x4f. It is 0x43.'],
    program: asm`
.text
.globl _start
_start:
    # A number
    li t0, 0x2f

    # Add hexadecimal 20 to it
    addi t2, t0, 20

${ENDING}`,
    registers: ['t0', 't2'],
    expect: {t0: 0x2f, t2: 0x4f},
    again: [{name: 't0', register: 't0', from: 0x2f, to: 0xff, expect: {t0: 0xff, t2: 0x11f}}],
    hints: [
      {phase: 'registers', regs: {t2: 0x43}, source: String.raw`\b0x14\b`, text: 'The number 0x14 is only another way to write twenty. Which hexadecimal number is two sixteens and no ones?'},
      {phase: 'registers', regs: {t2: 0x43}, text: 'The processor added twenty. Look at the number at the end of line 8. What has to stand before it, so that the assembler reads a hexadecimal number?'},
      {phase: 'registers', regs: {t2: 0x3f}, text: 'You added one sixteen. How many sixteens and ones are there in hexadecimal 20?'},
      {phase: 'registers', wrong: ['t0'], text: 'The number in `t0` has changed. It should only be read.'},
      {phase: 'again', text: 'The answer 0x4f is right for 0x2f only. The page put 0xff in `t0` and the answer did not follow. Let the processor add.'},
    ],
    general: 'Look at the number at the end of line 8. What is it worth, and what should it be worth?',
    pass: 'Without the mark `0x` the assembler reads a number as decimal.',
  },
};
