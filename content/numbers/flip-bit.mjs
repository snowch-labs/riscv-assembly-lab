// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'flip-bit',
  title: 'Flip a bit, and switch one off',
  objective: 'Change one bit and keep the other 63.',
  hex: true,
  intro: [
    'You can look at a bit and switch a bit on. Two jobs are left: turn a bit round, and switch a bit off.',
    'The name `xori` is short for “exclusive or immediate”. An `xori` works bit by bit. A bit of its answer is 1 when that bit is 1 in one of the numbers and 0 in the other. That is what exclusive means: one or the other, but not both.',
  ],
  program: asm`
.text
.globl _start
_start:
    # 0xb4 is 1011 0100 in bits
    li t0, 0xb4

    # 0x20 is 0010 0000 in bits
    xori t1, t0, 0x20

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  question: {
    line: 8,
    text: 'Bit 5 is on in both numbers. What does line 8 put in `t1`?',
    choices: [
      {value: '0x94', label: '0x94', right: true,
        head: 'You chose 0x94. Your guess is right.',
        text: 'Bit 5 is 1 in both numbers, so it is 0 in the answer. Every other bit is 0 in the mask, and comes through as it was.'},
      {value: '0xb4', label: '0xb4',
        mistake: 'xori switches bits on, like ori',
        head: 'You chose 0xb4, but the answer is 0x94.',
        text: 'An `ori` would leave bit 5 on. For `xori` a bit that is 1 in both numbers is 0 in the answer. So bit 5 goes off.'},
      {value: '0xd4', label: '0xd4',
        mistake: 'Bit operations add the numbers',
        head: 'You chose 0xd4, but the answer is 0x94.',
        text: 'Nothing is added here. Each bit is worked out by itself, and nothing carries. Bit 5 is 1 in both numbers, so it goes off.'},
    ],
    none: {head: 'The answer is 0x94.', text: 'Bit 5 is 1 in both numbers, so it is 0 in the answer. Every other bit is 0 in the mask, and comes through as it was.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step two times. Which digit of `t0` is different in `t1` in hexadecimal?',
  why: [
    'An `xori` turns round each bit that is 1 in the mask. Bit 5 was on, so it went off. If bit 5 had been off, it would have gone on.',
    'To switch a bit off, whatever it was, use `andi` with a mask that is 1 everywhere except in that bit. Then every other bit comes through.',
    'You need not write 63 ones. Put `~` in front of a number, and the assembler turns all its bits round. So ~0x20 is the mask that leaves out bit 5.',
  ],
  tries: ['Add the line below after line 8 and step through the program again. What happens when you turn the same bit round twice?', {code: '    xori t1, t1, 0x20'}],
  takeaway: 'Use `xori` to turn bits round. To switch bits off use `andi` with a mask that is 0 only in those bits.',
  fix: {
    goal: ['This program should copy `t0` to `t2` with bit 4 switched off. All the other bits stay as they are. The answer should be 0x1a4, but one more bit is lost.'],
    program: asm`
.text
.globl _start
_start:
    # 0x1b4 is 1 1011 0100
    li t0, 0x1b4

    # 0xef is 1110 1111 in bits
    andi t2, t0, 0xef

${ENDING}`,
    registers: ['t0', 't2'],
    expect: {t0: 0x1b4, t2: 0x1a4},
    again: [
      {name: 'off', register: 't0', from: 0x1b4, to: 0x1a4, expect: {t0: 0x1a4, t2: 0x1a4}},
      {name: 'long', register: 't0', from: 0x1b4, to: -1, expect: {t0: -1, t2: -17}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t0'], text: 'The number in `t0` has changed. Your program should only read that number.'},
      {phase: 'registers', regs: {t2: 0x194}, text: 'Now bit 5 is off, and bit 4 is still on. How much is bit 4 worth?'},
      {phase: 'registers', regs: {t2: 0x10}, text: 'Your program keeps bit 4 and loses the other bits. Bit 4 should go off, and the other bits should stay.'},
      {phase: 'registers', regs: {t2: 0xa4}, text: 'The mask 0xef is 1 only in its lowest eight bits, apart from bit 4. The number in `t0` has a ninth bit. Which mask is 1 everywhere else?'},
      {phase: 'again', fails: ['off'], text: 'The answer is right when bit 4 is on. The page also tried a number with bit 4 off already, and your program switched bit 4 on. Bit 4 should stay off.'},
      {phase: 'again', fails: ['long'], text: 'Your program saves the ninth bit, but not the bits above it. A register has 64 bits. Is there a mask that is 1 in every bit except bit 4?'},
      {phase: 'again', text: 'The answer is right for 0x1b4 only. The page tried other numbers, and `t2` did not follow. Work the answer out from `t0` itself.'},
    ],
    general: 'Every bit of `t0` should come through except bit 4. So the mask needs a 0 in bit 4, and a 1 in the other 63 bits.',
    solution: {change: [['t0, 0xef', 't0, ~0x10']],
      why: 'Bit 4 is worth 0x10, and the mark `~` turns every bit, so the mask is 0 in bit 4 and 1 everywhere else.'},
    pass: 'Bit 4 is off at the end, whatever it was before, and all the other bits are safe.',
  },
};
