// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'more-practice',
  title: 'Ask about any bit',
  objective: 'Optional. Shift by a number in a register.',
  hex: true,
  intro: [
    'In lesson {test-bit} the mask was part of the program, so it always asked about the same bit. This time the number of the bit is in a register.',
    'A shift can take the number of places from a register too. The instruction `srl` is `srli` with a register at the end. In the same way there are `sll` and `sra` for the others.',
  ],
  action: 'run',
  registers: ['t0', 't1', 't2'],
  answer: 'srl t2, t0, t1\n    andi t2, t2, 1',
  fix: {
    goal: ['Is a bit of the number in `t0` on or off? The register `t1` says which bit. Remember that the first one is bit 0.', {list: [
      'Put 1 in `t2` when the bit is on',
      'Put 0 in `t2` when it is off',
      'Do not change `t0` or `t1`',
    ]}],
    program: asm`
.text
.globl _start
_start:
    # 0xb4 is 1011 0100 in bits
    li t0, 0xb4

    # Which bit?
    li t1, 5

    # Your code here


${ENDING}`,
    expect: {t0: 0xb4, t1: 5, t2: 1},
    again: [
      {name: 'off', register: 't1', from: 5, to: 6, expect: {t0: 0xb4, t1: 6, t2: 0}},
      {name: 'first', register: 't1', from: 5, to: 0, expect: {t0: 0xb4, t1: 0, t2: 0}},
      {name: 'top', register: 't0', from: 0xb4, to: -1, expect: {t0: -1, t1: 5, t2: 1}},
      {name: 'none', register: 't0', from: 0xb4, to: 0x14, expect: {t0: 0x14, t1: 5, t2: 0}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t0', 't1'], text: 'One of the two numbers has changed. They should only be read. Use `t2` or another register for your work.'},
      {phase: 'registers', regs: {t2: 0x20}, text: 'That picks out the right bit, but it is still in its own place, where it is worth 0x20. The answer should be 1.'},
      {phase: 'registers', regs: {t2: 5}, text: 'Now bit 5 is on the right, but the bits above it came along. Which instruction keeps only bit 0?'},
      {phase: 'registers', regs: {t2: 0}, text: 'The answer should be 1, because bit 5 is on. Move it to the right end first, where it is worth 1.'},
      {phase: 'again', text: 'It is right for bit 5 of 0xb4 only. The page tried other bits and other numbers. Work the answer out from both registers.'},
    ],
    general: 'Two steps are enough. Move the bit that you want to the right end, and then keep only that one.',
    pass: 'Your program can look at any of the 64 bits.',
  },
};
