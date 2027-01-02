// SPDX-License-Identifier: MIT
// The chapter's task: count the parts that RESET holds in reset, and keep the count in SRAM. It needs a load from a
// part, a test of each bit, and a word of SRAM that starts at 0.
import {asm} from '../system.mjs';
import {ENDS} from '../pico/setup.mjs';

export default {
  id: 'task',
  title: 'How many parts are asleep?',
  objective: 'Read a register of the chip, count its bits that are 1 in a loop, and keep the count in SRAM.',
  intro: ['This time you write the whole loop. You need lesson {chip-parts} for RESET, and lesson {program-lives} for a word of SRAM.'],
  action: 'run',
  registers: ['t1', 't2', 'a0'],
  hex: true,
  fix: {
    goal: ['How many parts does the board hold in reset when your program starts? Each bit of RESET that is 1 is one part.', {list: [
      'Count the bits of `t1` that are 1. Do not change `t1`',
      'Keep the count in the word of SRAM that `t2` points to, and add 1 there for each part',
      'The last line loads the count into `a0`',
    ]}, 'SRAM holds left-over bytes at the start, so store 0 there first.'],
    program: asm`
.text
.globl _start
_start:
    li t0, 0x40020000 # RESETS
    lw t1, 0(t0) # RESET
    li t2, 0x20000000 # SRAM

    # Your code here

    lw a0, 0(t2)
stop:
    j stop
`,
    expect: {a0: 20, t1: 0x0d5df93f},
    again: [
      {name: 'none', register: 't1', from: 0x0d5df93f, to: 0, expect: {a0: 0, t1: 0}},
      {name: 'one', register: 't1', from: 0x0d5df93f, to: 0x200, expect: {a0: 1, t1: 0x200}},
      {name: 'top', register: 't1', from: 0x0d5df93f, to: -2147483647, expect: {a0: 2, t1: -2147483647}},
      {name: 'all', register: 't1', from: 0x0d5df93f, to: -1, expect: {a0: 32, t1: -1}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. Does the copy that you shift get smaller each time, and does the branch stop when it is 0?'},
      {phase: 'crash', text: 'A load or a store stops the program. Keep the count where `t2` points, and leave that register as it is.'},
      {phase: 'registers', wrong: ['t1'], text: 'The number in `t1` has changed. Copy it first, and shift the copy.'},
      {phase: 'registers', regs: {a0: 0}, text: 'The count is 0 at the end. Does each round load the word that `t2` points to, add 1 and store it back?'},
      {phase: 'registers', regs: {a0: 19}, text: 'Your count is one too few. Does the loop test the last bit that is 1 before it ends?'},
      {phase: 'again', fails: ['top', 'all'], text: 'Nearly. The page also tried a number with bit 31 on, and the count went wrong. Shift the copy with `srli` instead, which brings in 0 at the top.'},
      {phase: 'again', fails: ['none'], text: 'Nearly. The page also tried 0, with no part asleep, and the count was not 0. Test the copy before the first round.'},
      {phase: 'again', text: 'The count is right for this board, but not for other numbers in RESET. Count the bits of `t1` with a loop.'},
      {phase: 'registers', wrong: ['a0'], text: 'The count in SRAM is wrong at the end. Did you store 0 where `t2` points before the loop?'},
      ...ENDS,
    ],
    general: 'Store 0 where `t2` points. Copy `t1` and, while the copy is not 0, test its bit 0, add 1 in SRAM for a 1, and shift the copy right.',
    solution: {change: [['    # Your code here\n', `    sw x0, 0(t2)
    mv t3, t1
next:
    beq t3, x0, done
    andi t4, t3, 1
    srli t3, t3, 1
    beq t4, x0, next
    lw t5, 0(t2)
    addi t5, t5, 1
    sw t5, 0(t2)
    j next
done:
`]], why: 'Each round tests one bit and shifts it away, and each bit of 1 adds 1 to the count in SRAM.'},
    pass: 'You counted the parts asleep, and kept the count in SRAM. The page also tried 0, 1, 2 and 32 parts.',
  },
};
