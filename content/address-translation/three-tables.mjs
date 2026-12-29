// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';
import {ADDRESS_PARTS} from '../pictures.mjs';

export default {
  id: 'three-tables',
  title: 'Three tables in a row',
  objective: 'Follow the processor through the three tables, and find the entry that each level uses.',
  intro: [
    ADDRESS_PARTS,
    'The processor reads three tables of the page table in a row, one at each level. Each table has 512 entries, and 9 bits of the address choose one. Here `count` is at 0x11108.',
  ],
  program: asm`
.data
count:
    .dword 5
.text
.globl _start
_start:
    la t0, count
    li t1, 7
    sd t1, 0(t0)
    ld t2, 0(t0)

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  runTo: {line: 10},
  registers: ['t0', 't1', 't2'],
  hex: true,
  pages: ['t0'],
  question: {
    line: 10,
    until: 10,
    text: 'The `ld` on line 10 loads from `count` at 0x11108. Which entry of the table at level 0 does the processor use?',
    choices: [
      {value: 'A', label: 'Entry 0',
        mistake: 'The top bits of the address choose the entry at level 0',
        head: 'You chose A, but the processor uses entry 17.',
        text: 'The top 9 bits are for level 2, and they are all 0 here. Level 0 has the 9 bits just above the place in the page.'},
      {value: 'B', label: 'Entry 17', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Without its last three digits, 0x11108 is 0x11, and that is 17. Those are the 9 bits for level 0.'},
      {value: 'C', label: 'Entry 33',
        mistake: 'The place in the page, 0x108 divided by 8, chooses the entry',
        head: 'You chose C, but the processor uses entry 17.',
        text: 'The place in the page, 0x108, chooses a byte in the real page at the end. The entry comes from the 9 bits above it.'},
    ],
    none: {head: 'The processor uses entry 17 at level 0.', text: 'Without its last three digits, 0x11108 is 0x11, and that is 17. Those are the 9 bits for level 0.'},
  },
  run: 'Choose Run to line 10. Under Page table, read the index of each level for the address in `t0` here, from level 2 down to level 0.',
  follow: 'Choose Step to go one line at a time. Each load and store of `count` goes through the same three rows.',
  why: [
    'A register named `satp` holds the number of the real page of the table at level 2. The top 9 bits of 0x11108 are 0, so the processor read entry 0 there. The 9 bits for level 1 are 0 too.',
    'Bits 10 to 53 of each entry hold the number of a real page. Above level 0 that page is the next table. At level 0, entry 17 holds the page of `count` here, and the lowest 12 bits of the address go on its end.',
    'The lowest 10 bits of an entry hold its bits, such as V for valid. An entry without V needs no table below it, so a program with few pages needs only a few tables. An entry above level 0 with R (read) or X (run) ends the walk early with a larger page, as Linux has for its own memory.',
  ],
  tries: ['Change line 7 to an `mv` that copies the stack pointer `sp` here. Then `t0` holds an address on the stack. The stack lies near the top of the addresses of the program. Which indexes change? Decide first, then step through the program.'],
  takeaway: 'Each level takes 9 bits of the address. Level 0 takes the 9 bits just above the place in the page, and each level above takes the next 9.',
  fix: {
    goal: ['This program should find the index that an address uses at level 1. It finds the one for level 0.', {list: [
      'The register `a1` should end with 37',
      'The page also tries other addresses in `t0`',
    ]}],
    program: asm`
.text
.globl _start
_start:
    li t0, 0x4a5f3e8   # address
    srli a1, t0, 12
    andi a1, a1, 511

${ENDING}`,
    registers: ['t0', 'a1'],
    expect: {a1: 37},
    again: [
      {name: 'another address', register: 't0', from: 0x4a5f3e8, to: 0x3ff5e01234, expect: {a1: 431}},
      {name: 'a small address', register: 't0', from: 0x4a5f3e8, to: 0x11108, expect: {a1: 0}},
    ],
    hints: [
      {phase: 'registers', regs: {a1: 95}, text: 'The register `a1` holds 95, the index at level 0. The `srli` here moves the address on by 12 bits only, past the place in the page.',
        more: 'Level 1 has the 9 bits above the 9 bits of level 0. So the shift is 12 and 9 more.'},
      {phase: 'registers', regs: {a1: 0}, source: String.raw`\bsrli\s+a1\s*,\s*t0\s*,\s*(?:2[2-9]|[3-6]\d)\b`, text: 'The register `a1` holds 0, the index at level 2. The `srli` here shifts too far.'},
      {phase: 'registers', regs: {a1: 74}, text: 'The register `a1` holds 74. The `srli` here shifts by one bit too few.'},
      {phase: 'registers', regs: {a1: 18}, text: 'The register `a1` holds 18. The `srli` here shifts by one bit too many.'},
      {phase: 'registers', text: 'The register `a1` should hold the 9 bits for level 1, bits 21 to 29 of the address in `t0` here. Shift them down to bit 0, then keep 9 bits.'},
      {phase: 'again', text: 'The register `a1` is right for one address only. The page put other addresses in `t0` here. Work the index out from `t0` here, and keep all 9 bits with 511.'},
    ],
    general: 'Shift the address right by 21 bits, past the place in the page and the 9 bits of level 0. Then keep 9 bits.',
    solution: {change: [['    srli a1, t0, 12', '    srli a1, t0, 21']], why: 'The 12 bits of the place in the page and the 9 bits of level 0 lie below the bits of level 1.'},
    pass: 'The register `a1` holds the index at level 1. The page also tried other addresses, and the index followed.',
  },
};
