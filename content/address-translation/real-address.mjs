// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'real-address',
  title: 'A real address',
  objective: 'See that an address of a program is not where its bytes are in memory, and which part of it stays the same.',
  intro: [
    'Linux gives each program addresses of its own. The processor turns each one into an address in the real memory, with a page table that Linux keeps for the program.',
    'The panel Page table shows that work for one label. Here the label `count` is at 0x11104 in the program.',
  ],
  program: asm`
.data
count:
    .dword 5
.text
.globl _start
_start:
    la t0, count
    li t1, 6
    sd t1, 0(t0)

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  runTo: {line: 9},
  registers: ['t0', 't1'],
  hex: true,
  pages: ['count'],
  question: {
    line: 9,
    until: 9,
    text: 'The label `count` is at 0x11104 in the program, and the `sd` on line 9 stores 6 there. Where are those bytes in the real memory?',
    choices: [
      {value: 'A', label: 'At 0x11104, the same address',
        mistake: 'The address that a program uses is where its bytes are in memory',
        head: 'You chose A, but the real address is another one.',
        text: 'Linux gave this page of the program a real page of its own choice. Only the last three digits, 104, are the same.'},
      {value: 'B', label: 'Elsewhere, at an address that ends in 104', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The page of `count` is somewhere else in the real memory. Inside the page, `count` is at the same place, so the last three digits stay 104.'},
      {value: 'C', label: 'Elsewhere, with nothing in common',
        mistake: 'Linux puts each byte of a program wherever it likes',
        head: 'You chose C, but the real address ends in 104 too.',
        text: 'Linux chooses where each page goes, and not where each byte goes. Inside the page, `count` keeps its place, so the last three digits stay 104.'},
    ],
    none: {head: 'The real address of `count` ends in 104.', text: 'The page of `count` is somewhere else in the real memory. Inside the page, `count` is at the same place, so the last three digits stay 104.'},
  },
  run: 'Choose Run to line 9. Under Page table, compare the address of `count` in the program with its real address.',
  follow: 'Choose Step to go one line at a time. Before the `sd` on line 9 has run, the last row says not valid. Watch it change. Under Bits, each letter names a bit of the entry that is 1, such as V for valid. Lesson {page-rights} explains the others.',
  why: [
    'The page table does not say where each byte is. It says where each page of 4096 bytes is in the real memory. So the table needs one entry for each page, and not one for each byte.',
    'A page has 4096 bytes, and 4096 is 2 to the power 12. So the lowest 12 bits of an address say where in its page a byte is. These bits stay the same. In hexadecimal they are the last three digits.',
    'Linux often gives a page its real place only when the program first uses it. Here the entry of `count` was not valid before line 9. So the `sd` caused a page fault, as in lesson {fresh-page}: a trap into Linux for a page that the table does not allow. Linux filled the entry, and the `sd` ran again.',
  ],
  tries: ['Copy line 3 to a new line straight after line 1. Now `count` is 8 bytes further on. Do the last three digits of its real address change too? Decide first, then step through the program.'],
  takeaway: 'An address of a program is not a real address. The page table gives the real page, and the lowest 12 bits, the place in the page, stay the same.',
  fix: {
    goal: ['This program should work out a real address, as the processor does. The register `t0` holds an address of a program, and `t1` the real address of its page. The sum in `a1` is wrong.', {list: [
      'The register `a1` should end with 0x8042f5c8',
      'The page also tries other numbers in `t0` and `t1`',
    ]}],
    program: asm`
.text
.globl _start
_start:
    li t0, 0x135c8    # address
    li t1, 0x8042f000 # real page
    li t2, 4096
    and t2, t0, t2
    add a1, t1, t2

${ENDING}`,
    registers: ['t0', 't1', 't2', 'a1'],
    expect: {a1: 0x8042f5c8},
    again: [
      {name: 'address', register: 't0', from: 0x135c8, to: 0x2a9e5, expect: {a1: 0x8042f9e5}},
      {name: 'real page', register: 't1', from: 0x8042f000, to: 0x81116000, expect: {a1: 0x811165c8}},
    ],
    hints: [
      {phase: 'build', message: 'illegal operands `andi', text: 'An `andi` takes a number from -2048 to 2047, and a number with 12 bits that are all 1 is too large. Put it in a register with an `li` first, as the program does.'},
      {phase: 'registers', regs: {a1: 0x80430000}, text: 'The register `a1` holds the real page plus 4096. The mask in `t2` here keeps only bit 12 of the address, and the place in the page is in the 12 bits below it.',
        more: 'A mask with the 12 lowest bits all 1 keeps the place in the page. That is 4095, not 4096.'},
      {phase: 'registers', regs: {a1: 0x8042f000}, text: 'The register `a1` holds only the real page, so the `and` kept nothing of the address. Do the address in `t0` and the mask in `t2` both reach it here?',
        more: 'A mask with the 12 lowest bits all 1 keeps the place in the page. That is 4095, not 4096.'},
      {phase: 'registers', regs: {a1: 0x804425c8}, text: 'The register `a1` holds the real page plus the whole address of the program. Add only the place in the page, the 12 lowest bits of `t0` here.'},
      {phase: 'registers', text: 'The register `a1` should hold the real page plus the place in the page. That place is the 12 lowest bits of the address in `t0` here.'},
      {phase: 'again', text: 'The register `a1` is right for these numbers only. The page put other numbers in `t0` and `t1` here. Work the sum out from both, and keep all 12 lowest bits of the address.'},
    ],
    general: 'Keep the 12 lowest bits of `t0` here with a mask that has those bits all 1. Add them to the real page in `t1` here.',
    solution: {change: [['    li t2, 4096', '    li t2, 4095']], why: 'In 4095 the 12 lowest bits are all 1, so the `and` keeps the place in the page and nothing above it.'},
    pass: 'The register `a1` holds the real address: the real page plus the place in the page. The page also tried other numbers, and the sum followed.',
  },
};
