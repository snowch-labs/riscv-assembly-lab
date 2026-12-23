// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'branch-pieces',
  title: 'Find where a branch goes',
  objective: 'Optional, and harder. Put the distance of a branch together from its pieces.',
  intro: [
    'A branch holds how far to go. But the bits of that distance stand in four different places, so that the registers can stay where they always are.',
    'The table shows the pieces. Bit 0 of the distance is not in the instruction, because a distance is always even.',
    {table: {head: ['Bits of the branch', 'Bits of the distance'], rows: [['8 to 11', '1 to 4'], ['25 to 30', '5 to 10'], ['7', '11'], ['31', '12 and all above, the sign']]}},
  ],
  action: 'run',
  registers: ['t0', 't1', 't2', 't3'],
  hex: true,
  memory: {code: 'instructions'},
  whole: true,
  fix: {
    goal: ['Find the distance of the branch, and leave the distance in `t2` at the end. The branch here goes back by 8 bytes, so `t2` should hold -8. The address of the branch is in `t0` at the start.', 'One way is to make one piece at a time in another register, and to join the piece and `t2` with an `or` each time.'],
    program: asm`
.data
code:
    # bne t0, x0, .-8
    .word 0xfe029ce3

.text
.globl _start
_start:
    la t0, code

    # Your code here


${ENDING}`,
    expect: {t2: -8},
    again: [
      {name: 'short', set: {code: {words: [0x00000663]}}, expect: {t2: 12}},
      {name: 'middle', set: {code: {words: [0x7e000063]}}, expect: {t2: 2016}},
      {name: 'bit 11', set: {code: {words: [0x000000e3]}}, expect: {t2: 2048}},
      {name: 'farthest', set: {code: {words: [0x7e000fe3]}}, expect: {t2: 4094}},
      {name: 'back', set: {code: {words: [0x80000063]}}, expect: {t2: -4096}},
      {name: 'registers', set: {code: {words: [0x01ff8663]}}, expect: {t2: 12}},
      {name: 'moved', address: 0x40000, expect: {t2: -8}},
    ],
    hints: [
      {phase: 'endless', text: 'The program never ends. This page needs no loop, because there is only one branch to read.'},
      {phase: 'crash', text: 'The program used an address where it has no memory. The address in `t0` is needed for the load. Does another line change `t0` before the load runs?'},
      {phase: 'registers', regs: {t2: 0}, text: 'The number in `t2` is 0 at the end. Begin with bits 8 to 11: move the instruction right by 7 and keep the bits of 30. That is the first piece.'},
      {phase: 'registers', regs: {t2: 24}, text: 'The first piece is right: bits 1 to 4 make 24. Next come bits 25 to 30, which are bits 5 to 10 of the distance.'},
      {phase: 'registers', regs: {t2: 2040}, text: 'Bits 1 to 10 are right. Bit 11 is still missing, and so is the sign.'},
      {phase: 'registers', regs: {t2: 4088}, text: 'Bits 1 to 11 are right. The leftmost bit of the branch is the sign, and the sign goes to bit 12 and to all bits above.'},
      {phase: 'registers', regs: {t2: 8184}, text: 'The leftmost bit goes to bit 12 now, but also to all bits above. Which shift makes copies of the leftmost bit?'},
      {phase: 'registers', regs: {t2: 8}, text: 'The size is right, but the sign is wrong. This branch goes back.'},
      {phase: 'start', text: 'Nearly. Your program works only if some register holds 0 before you put a number there. Which register does your program read first?'},
      {phase: 'again', source: String.raw`^(?![^]*\bcode\s*:)`, text: 'The page puts other branches at `code` to check your program, and that name is gone. Put the name back in front of the number.'},
      {phase: 'again', fails: ['registers'], text: 'Nearly. The page also tried a branch that compares other registers, and the bits of the registers came into the distance. Clear all bits that do not belong to the piece.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Use the address in `t0` and do not type one.'},
      {phase: 'again', text: 'The -8 is right for this branch, but not for every branch that the page tried. Go through the four pieces in the table. Does each piece go to its own bits, and does nothing else?'},
    ],
    general: 'Make each of the four pieces: move its bits to where they belong in the distance, and clear all others. Then join the pieces with `or` instructions.',
    solution: {change: [['# Your code here', `lw t1, 0(t0)
    # Bits 1 to 4
    srli t2, t1, 7
    andi t2, t2, 30
    # Bits 5 to 10
    srli t3, t1, 20
    andi t3, t3, 0x7e0
    or t2, t2, t3
    # Bit 11
    srli t3, t1, 7
    andi t3, t3, 1
    slli t3, t3, 11
    or t2, t2, t3
    # The sign
    srai t3, t1, 31
    slli t3, t3, 12
    or t2, t2, t3`]],
      why: 'Each piece is moved to its own bits of the distance, and an `or` puts the pieces together.'},
    pass: 'You have found the distance as the processor does. The page also tried the farthest branches in both directions.',
  },
};
