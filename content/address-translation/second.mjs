// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'may-write',
  title: 'Does the entry allow a store?',
  objective: 'Optional. Read a few bits of an entry, as the processor does before a store.',
  intro: ['The register `a0` holds an entry at level 0. Its bit 0 is V, bit 1 R, bit 2 W, bit 3 X and bit 4 U.'],
  action: 'run',
  registers: ['a0', 'a1'],
  hex: true,
  fix: {
    goal: ['Write the lines that put 1 in `a1` if the entry allows the program a store, and 0 if not. The entry allows a store when it has V, W and U.', {list: [
      'The register `a1` should end with 1 for this entry',
      'The page also tries an entry of the instructions, one without V, one of Linux without U, and one that allows a store',
    ]}],
    program: asm`
.text
.globl _start
_start:
    li a0, 0x205458d7 # entry
    # Put 1 in a1 if the entry
    # has V, W and U, else 0.

${ENDING}`,
    expect: {a1: 1},
    again: [
      {name: 'an entry of .text', register: 'a0', from: 0x205458d7, to: 0x20538c5b, expect: {a1: 0}},
      {name: 'an entry without V', register: 'a0', from: 0x205458d7, to: 0x205458d6, expect: {a1: 0}},
      {name: 'an entry without U', register: 'a0', from: 0x205458d7, to: 0x2004c8c7, expect: {a1: 0}},
      {name: 'an entry without D', register: 'a0', from: 0x205458d7, to: 0x20546857, expect: {a1: 1}},
    ],
    hints: [
      {phase: 'registers', regs: {a1: 4}, text: 'The register `a1` holds 4, the value of bit 2 in its place. Compare the bits that you keep with the value that they have when all of them are 1, so that `a1` gets 1.'},
      {phase: 'registers', regs: {a1: 5}, text: 'The register `a1` holds 5, bits 0 and 2 in their places. It should hold 1 when the bits are all 1.'},
      {phase: 'registers', regs: {a1: 21}, text: 'The register `a1` holds 21, bits 0, 2 and 4 in their places. It should hold 1 when all three are 1.'},
      {phase: 'registers', text: 'The register `a1` should hold 1 for this entry, which has V, W and U. V is bit 0, W bit 2 and U bit 4.'},
      {phase: 'again', fails: ['an entry without D'], text: 'This entry allows a store too: it has V, W and U. On this processor D only says that the page was changed. Test only V, W and U.'},
      {phase: 'again', fails: ['an entry without V', 'an entry without U'], text: 'Entries without V or without U allow no store, even with W. Test bits 0 and 4 too.'},
      {phase: 'again', fails: ['an entry without U'], text: 'An entry without U belongs to Linux, and a program may not use its page, even with V and W. Test bit 4 too.'},
      {phase: 'again', fails: ['an entry without V'], text: 'An entry without V allows nothing, even with its W. Test bit 0 too.'},
      {phase: 'again', text: 'The register `a1` is right for this entry only. The page put other entries in `a0` here. Read the bits of each entry.'},
    ],
    general: 'Keep bits 0, 2 and 4 of the entry with an `andi` and 21. The entry allows a store when all three are 1, so when the result is 21.',
    solution: {change: [['    # Put 1 in a1 if the entry\n    # has V, W and U, else 0.\n', `    li a1, 0
    andi t0, a0, 21 # V, W, U
    li t1, 21
    bne t0, t1, done
    li a1, 1
done:
`]], why: 'The `andi` keeps V, W and U, and only an entry with all three of them gives 21.'},
    pass: 'The register `a1` says whether the entry allows a store. Without that, the store goes to Linux, which may still allow it, as for a copy. The page tried four more entries.',
  },
};
