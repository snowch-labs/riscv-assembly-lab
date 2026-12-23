// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'test-bit',
  title: 'Look at one bit, and switch one on',
  objective: 'Pick one bit out of a number.',
  hex: true,
  intro: [
    'Programs often keep several small answers in one number, one bit for each. Then you need to look at one bit and leave out the others.',
    'Bits are counted from the right, and the first one is bit 0. So bit 5 is worth 32, or 0x20. The instruction `andi` compares two numbers bit by bit. A bit of the answer is 1 only when it is 1 in both.',
  ],
  program: asm`
.text
.globl _start
_start:
    # 0xb4 is 1011 0100 in bits
    li t0, 0xb4

    # 0x20 is 0010 0000 in bits
    andi t1, t0, 0x20

${ENDING}`,
  action: 'step',
  registers: ['t0', 't1'],
  question: {
    line: 8,
    text: 'Bit 5 of `t0` is 1. What does this line put in `t1`?',
    choices: [
      {value: '0x1', label: '0x1',
        mistake: 'A test answers 1 for yes',
        head: 'You chose 0x1, but it is 0x20.',
        text: 'An `andi` does not answer yes or no. It keeps bit 5 in its own place, and there it is worth 0x20.'},
      {value: '0x20', label: '0x20', right: true,
        head: 'You chose 0x20. That is right.',
        text: 'Only bit 5 is 1 in both numbers. It stays in its own place, and there it is worth 0x20.'},
      {value: '0xb4', label: '0xb4',
        mistake: 'The number comes back whole if the bit is set',
        head: 'You chose 0xb4, but it is 0x20.',
        text: 'Every bit that is 0 in 0x20 is 0 in the answer. Only bit 5 is left, and it is worth 0x20.'},
    ],
    none: {head: 'It is 0x20.', text: 'Only bit 5 is 1 in both numbers. It stays in its own place, and there it is worth 0x20.'},
  },
  run: 'Choose Step until line 8 has run.',
  why: [
    'The answer is 0x20 because bit 5 is on. If it were off, the answer would be 0. So 0 means off, and any other answer means on.',
    'A number that picks out bits, such as 0x20 here, is called a mask.',
    'The instruction `ori` works bit by bit too. A bit of its answer is 1 when it is 1 in one of the numbers or in both. So `ori` with a mask switches those bits on and leaves the others as they are.',
  ],
  tries: ['Change 0xb4 to 0x94 and step through it again. Bit 5 is off in 0x94. What is in `t1` now?'],
  takeaway: 'A mask with `andi` keeps the bits you ask for, and makes every other bit 0.',
  fix: {
    goal: ['This program should copy `t0` to `t2` with bit 0 switched on. All the other bits stay as they are. Bit 0 is on already here, so the answer should be 0xb5 again. The program changes it to 0xb6.'],
    program: asm`
.text
.globl _start
_start:
    # 0xb5 is 1011 0101 in bits
    li t0, 0xb5

    # Switch bit 0 on
    addi t2, t0, 1

${ENDING}`,
    registers: ['t0', 't2'],
    expect: {t0: 0xb5, t2: 0xb5},
    again: [
      {name: 'off', register: 't0', from: 0xb5, to: 0xb4, expect: {t0: 0xb4, t2: 0xb5}},
      {name: 'long', register: 't0', from: 0xb5, to: 0x120000000b2, expect: {t0: 0x120000000b2, t2: 0x120000000b3}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t0'], text: 'The number in `t0` has changed. It should only be read.'},
      {phase: 'registers', regs: {t2: 0}, text: 'Nothing is in `t2` yet. The answer should go there, and `t0` should stay as it is.'},
      {phase: 'registers', regs: {t2: 1}, text: 'That keeps bit 0 and loses all the others. They should stay as they are.'},
      {phase: 'registers', regs: {t2: 0xb6}, text: 'Bit 0 was on already, so adding 1 carried into the next bit. Line 8 needs an instruction that switches a bit on and never carries. Which one is that?'},
      {phase: 'registers', regs: {t2: 0xb4}, text: 'Bit 0 is off now. The instruction you chose turns a bit round. This one should be on, whatever it was before.'},
      {phase: 'again', text: 'It is right when bit 0 is on already. The page also tried a number where it is off, and one with more bits. Start from the whole of `t0` and switch the bit on.'},
    ],
    general: 'All the bits of `t0` should come through, and bit 0 should be 1 at the end. Line 8 needs the instruction in this lesson that does that.',
    pass: 'The bit is on at the end, whether it was on or off before.',
  },
};
