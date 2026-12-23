// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'Ask about any bit',
  objective: 'Write the lines that look at one bit.',
  hex: true,
  intro: [
    'This time you write the work yourself. Lesson {test-bit} has the mask, and lesson {shift} has the shift.',
    'One thing is new. A shift can take the number of places from a register. The name of such a shift has no `i` at the end, so the shift to the right is `srl` then.',
  ],
  action: 'run',
  registers: ['t0', 't1', 't2'],
  fix: {
    goal: ['Is a bit of the number in `t0` on or off? The register `t1` says which bit. Remember that the first bit is bit 0.', {list: [
      'Put 1 in `t2` when the bit is on',
      'Put 0 in `t2` when the bit is off',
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
      {phase: 'build', source: String.raw`\bs[rl][la]i\s+\w+\s*,\s*\w+\s*,\s*[ast]\d`, text: 'This shift needs a number at the end, but the place is in a register. The same shift without the last letter of its name takes a register there.'},
      {phase: 'registers', wrong: ['t0', 't1'], text: 'One of the two numbers has changed. Your program should only read the two numbers. Use `t2` or another register for your work.'},
      {phase: 'registers', regs: {t2: 0x20}, text: 'Your program picks out the right bit, but the bit is still in its own place, where it is worth 0x20. The answer should be 1.'},
      {phase: 'registers', regs: {t2: 5}, text: 'Now bit 5 is on the right, but the bits above it came along. Which instruction keeps only bit 0?'},
      {phase: 'registers', regs: {t2: 0}, text: 'The answer should be 1, because bit 5 is on. Move bit 5 to the right end first, where it is worth 1.'},
      {phase: 'again', text: 'The answer is right for bit 5 of 0xb4 only. The page tried other bits and other numbers. Work the answer out from both registers.'},
    ],
    general: 'Two steps are enough. Move the bit that you want to the right end, and then keep only that bit.',
    solution: {change: [['# Your code here', 'srl t2, t0, t1\n    andi t2, t2, 1']],
      why: 'The shift moves the wanted bit to the right end, and `andi` keeps only that bit.'},
    pass: 'Your program can look at any of the 64 bits.',
  },
};
